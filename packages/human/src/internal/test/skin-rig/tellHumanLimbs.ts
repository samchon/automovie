/**
 * Print the sections of the leg from the thigh to the ankle and those of the arm across the wrist, before the parts are joined.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanLimbs.ts averageWoman averageMan`
 * from packages/human. A first word `sides` compares the leg with its mirrored forms instead. Every length is in millimetres and tells how far the skin lies from the straight line between the joints.
 */
import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";

import { closeHumanLegs } from "../../../executable/capture/closeHumanLegs";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_LEG_FORM } from "../../profile-loft/limb/HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";
import { partHumanLegs } from "../../profile-loft/limb/partHumanLegs";
import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "./IHumanTestBody";
import { drawHumanTestBody } from "./drawHumanTestBody";
import { readHumanSkinFlat } from "./readHumanSkinFlat";

/** Places of the leg in bones, from the seat over the crotch to the ankle. */
const PLACES: readonly number[] = [0.1, 0.14, 0.18, 0.22, 0.247, 0.26, 0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.88, 0.905, 0.93, 0.95, 0.97, 0.985, 1, 1.015, 1.03, 1.05, 1.07, 1.084, 1.1, 1.12, 1.16, 1.2, 1.24, 1.28, 1.29, 1.3, 1.311, 1.32, 1.33, 1.34, 1.36, 1.38, 1.4, 1.42, 1.44, 1.47, 1.5, 1.6, 1.7, 1.9, 2];
/** Way on both sides of the wrist whose sections are told. */
const BESIDE: number = 60;

function main([first, ...rest]: readonly string[]): void {
  const sides: boolean = first === "sides";
  for (const name of sides ? rest : [first!, ...rest]) {
    const params = name in HUMAN_TEST_PEOPLE ? HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE].params : HUMAN_CAST[name]!.parameters;
    if (sides) {
      tellSides(name, params);
      continue;
    }
    const drawn: IHumanTestBody = drawHumanTestBody(params);
    console.log([
      `== ${name}: knee ${drawn.body.kneeBreadth.toFixed(1)}, both ankle bones ${drawn.body.bimalleolarBreadth.toFixed(1)}, wrist ${drawn.body.wristCircumference.toFixed(1)}`,
      ...tellLeg(drawn), ...tellWrist(drawn), ...drawn.notes.map(({ node, detail }) => `not met, ${node}: ${detail}`),
    ].join("\n"));
  }
}

/** The leg as its form states it, with every mark on the other side, and with the middles of the sections there too. */
function tellSides(name: string, params: IAutoMovieHumanParameters): void {
  const swellings: IHumanLimbForm["swellings"] = Object.fromEntries(Object.entries(HUMAN_LEG_FORM.swellings)
    .map(([key, swelling]) => [key, { ...swelling, direction: (540 - swelling.direction) % 360 }]));
  const forms: Readonly<Record<string, IHumanLimbForm>> = {
    "as stated": HUMAN_LEG_FORM,
    "marks on the other side": { ...HUMAN_LEG_FORM, swellings },
    "marks and middles on the other side":
      { ...HUMAN_LEG_FORM, swellings, stations: HUMAN_LEG_FORM.stations.map((station) => ({ ...station, side: -station.side })) },
  };
  for (const [form, leg] of Object.entries(forms)) {
    const { joints, sketches }: IHumanTestBody = drawHumanTestBody(params, { leg });
    const [hip, knee, ankle]: AutoMovieVector3Tuple[] = [joints.leftUpperLeg!, joints.leftLowerLeg!, joints.leftFoot!];
    const rows = Array.from({ length: 29 }, (_, i) => {
      const place: number = 0.3 + i * 0.06;
      const [from, to, share] = place < 1 ? [hip!, knee!, place] : [knee!, ankle!, place - 1];
      const [x, level, z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(from, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(to, from), share));
      const points: number[][] = sliceHumanSkin(level, [sketches.leg!.rows], []).map((point) => [point[0] - x, point[1] - z]);
      const by = (axis: number, sign: number): number[] => points.reduce((far, point) => (sign * point[axis]! > sign * far[axis]! ? point : far));
      return [place, by(0, 1), by(0, -1), by(1, 1), by(1, -1)] as const;
    });
    console.log([`== ${name}, ${form}. place: outside (its way forwards), inside (its way forwards), front (its way outwards), back (its way outwards)`,
      ...rows.map(([place, ...ends]) => `${place.toFixed(2)}: ${ends.map((end, i) => `${end[i < 2 ? 0 : 1]!.toFixed(1)} (${end[i < 2 ? 1 : 0]!.toFixed(0)})`).join(", ")}`)].join("\n"));
  }
}

/**
 * The skin of the hip over one thigh at the seat, and of the thigh at its fold. The foremost skin of the hip may lie inside the
 * bone, where the other thigh covers it below, so it is told for the whole half and for the part outside the bone.
 */
function tellFold({ body, joints, sketches: { trunk, leg } }: IHumanTestBody): string {
  const [hip, knee]: AutoMovieVector3Tuple[] = [joints.leftUpperLeg!, joints.leftLowerLeg!];
  const endsOf = (rows: typeof leg, level: number, from: number): string => {
    const points = sliceHumanSkin(level, [rows!.rows], []).filter(([left]) => left > from);
    const ahead: number[] = points.map((point) => point[1]);
    return `outside ${Math.max(...points.map(([left]) => left)).toFixed(1)}, front ${Math.max(...ahead).toFixed(1)}, back ${Math.min(...ahead).toFixed(1)}`;
  };
  const asideAt = (level: number): number => hip![0] + (knee![0] - hip![0]) * (hip![1] - level) / (hip![1] - knee![1]);
  const [seat, tape]: number[] = [body.buttockHeight + 1, HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1]];
  return `half of the hip at ${seat!.toFixed(0)}: ${endsOf(trunk, seat!, 0)}; outside the bone: ${endsOf(trunk, seat!, asideAt(seat!))}; thigh at ${tape!.toFixed(0)}: ${
    endsOf(leg, tape!, 0)}, outside the bone: ${endsOf(leg, tape!, asideAt(tape!))}`;
}

/** How far the rows of the leg lie from the plane between both thighs, from the seat to under the tape, in the directions beside the other leg. */
function tellWall({ body, joints, sketches: { leg } }: IHumanTestBody): string[] {
  const [hip, ankle]: AutoMovieVector3Tuple[] = [joints.leftUpperLeg!, joints.leftFoot!];
  const tape: number = HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1];
  const plane: ReturnType<typeof partHumanLegs> = partHumanLegs(body.thighCircumference, tape, hip!, ankle!);
  return leg!.rows.filter(([first]) => first![1] > tape - 30 && first![1] < body.buttockHeight + 10)
    .map((row) => `wall at ${row[0]![1].toFixed(1)}, plane ${plane(row[0]![1]).toFixed(2)}: ${[-4, -3, -2, -1, 0, 1, 2, 3, 4]
      .map((i) => row.at(i)!).map(([left, height]) => (left - plane(height)).toFixed(2)).join(" ")}`);
}

function tellLeg(drawn: IHumanTestBody): string[] {
  const { body, joints, sketches: { leg } }: IHumanTestBody = drawn;
  const bones: readonly AutoMovieVector3Tuple[] = [joints.leftUpperLeg!, joints.leftLowerLeg!, joints.leftFoot!];
  const [hip, knee, ankle]: { readonly height: number; readonly aside: number }[] = bones.map(([aside, height]) => ({ height, aside }));
  /** How far the thigh turns inwards from its rest to the pose of the pictures. */
  const turn: number = AutoMovieGeometryMath.atan2(knee!.aside - hip!.aside, hip!.height - knee!.height)
    - closeHumanLegs(body, { hip: hip!, knee: knee!, ankle: ankle! }).UpperLeg! * Math.PI / 180;
  const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
  return [`the thigh turns inwards by ${(turn * 180 / Math.PI).toFixed(2)} degrees`, tellFold(drawn), ...tellWall(drawn),
    `hip, knee and ankle, outwards, up and forwards: ${bones.map((bone) => bone.map((one) => one.toFixed(1)).join(" ")).join(", ")}`,
    "place, level: girth, breadth, depth; outside, inside, front, back; from the middle at rest, in the picture; flat within 1", ...PLACES.map((place) => {
    const bone: number = Math.min(1, Math.floor(place));
    const [x, level, z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(bones[bone]!, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(bones[bone + 1]!, bones[bone]!), place - bone));
    const points = sliceHumanSkin(level, [leg!.rows], []);
    const [across, along]: [number[], number[]] = [points.map((point) => point[0] - x), points.map((point) => point[1] - z)];
    const [inside, outside, back, front]: number[] = [Math.min(...across), Math.max(...across), Math.min(...along), Math.max(...along)];
    return `${place}, ${level.toFixed(0)}: ${[tapeHumanPoints(points), outside! - inside!, front! - back!].map((size) => size.toFixed(1)).join(", ")}; ${[outside, inside, front, back].map((size) => size!.toFixed(1)).join(", ")}; ${[
      inside! + x, hip!.aside + (inside! + x - hip!.aside) * cos - (hip!.height - level) * sin, readHumanSkinFlat(points)].map((size) => size.toFixed(1)).join(", ")}`;
  })];
}

function tellWrist({ joints, sketches: { arm } }: IHumanTestBody): string[] {
  const [elbow, wrist]: AutoMovieVector3Tuple[] = [joints.leftLowerArm!, joints.leftHand!];
  const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(wrist!, elbow!))!;
  const line: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints.leftIndexProximal!, joints.leftLittleProximal!);
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(line, AutoMovieGeometrySolidVector.scale(along, AutoMovieGeometrySolidVector.dot(line, along))))!;
  const beside: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(along, across);
  const [thumb, back]: [string, string] = ["thumb's side", AutoMovieGeometrySolidVector.dot(beside, AutoMovieGeometrySolidVector.cross(line, AutoMovieGeometrySolidVector.sub(joints.leftMiddleProximal!, wrist!))) > 0 ? "back" : "palm"];
  return [`way past the wrist, tilt: girth, breadth, depth; ${thumb}, little finger's side, ${back}, other side`, ...arm!.rows.flatMap((row): string[] => {
    const places: number[] = row.map((point) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, wrist!), along));
    const way: number = places.reduce((sum, one) => sum + one, 0) / row.length;
    if (Math.abs(way) > BESIDE) return [];
    const [a, b]: number[][] = [across, beside].map((axis) => row.map((point) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, wrist!), axis)));
    const [left, right, low, high]: number[] = [Math.max(...a!), Math.min(...a!), Math.max(...b!), Math.min(...b!)];
    const girth: number = row.reduce((sum, point, i) => sum + AutoMovieGeometrySolidVector.distance(point, row[(i + 1) % row.length]!), 0);
    return [`${way.toFixed(1)}, ${(Math.max(...places) - Math.min(...places)).toFixed(1)}: ${[girth, left! - right!, low! - high!, left!, right!, low!, high!].map((size) => size.toFixed(1)).join(", ")}`];
  })];
}

main(process.argv.slice(2));
