import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { layHumanShoulder } from "./layHumanShoulder";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;
/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
const TURNS: readonly number[] = [-90, -45, 0, 45, 90];

/** The average people, the widest neck base on a heavy trunk, and the narrowest on a slight one. */
const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["averageMan", HUMAN_TEST_PEOPLE.averageMan.params],
  ["heavyMan", HUMAN_TEST_PEOPLE.heavyMan.params],
  ["largeMan", HUMAN_TEST_PEOPLE.largeMan.params],
  ["child", HUMAN_TEST_PEOPLE.child.params],
  ["eli", HUMAN_CAST.eli!.parameters],
];

/** Greatest distance of two skins at the same places and turns. */
function apart(a: IHumanLimbTube["at"], b: IHumanLimbTube["at"], from: number, to: number): { off: number; place: number } {
  let [off, worst]: [number, number] = [0, from];
  for (let place: number = from; place <= to; place += 0.05) for (const turn of TURNS) {
    const [p, q]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [a(place, turn), b(place, turn)];
    const one: number = Math.max(...p.map((value, k) => Math.abs(value - q[k]!)));
    if (one > off) [off, worst] = [one, place];
  }
  return { off, place: worst };
}

/** Places at which a course over the trunk turns by more than the final skin's budget for a length. */
function turnsOf(from: number, to: number, read: (place: number) => number): number[] {
  const turns: number[] = [];
  let [way, extreme, at]: [number, number, number] = [0, read(from), from];
  for (let i: number = 1; i <= 80; ++i) {
    const place: number = from + (to - from) * i / 80;
    const value: number = read(place);
    if (way * (value - extreme) > 0) [extreme, at] = [value, place];
    else if (Math.abs(value - extreme) > BUDGET) {
      if (way) turns.push(at);
      [way, extreme, at] = [Math.sign(value - extreme), value, place];
    }
  }
  return turns;
}

describe.each(PEOPLE)("layHumanTrunk of %s", (_, params): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
  let laid: { readonly trunk: IHumanTrunk; readonly whole: IHumanLimbTube } | undefined;
  const fit = ({ way }: IHumanTrunk, form: IHumanLimbForm): IHumanLimbTube =>
    prepareHumanLimbTube(form, way, [0, 0, 1], body, undefined, undefined, true);
  const lay = (): NonNullable<typeof laid> => {
    if (!laid) {
      const trunk: IHumanTrunk = layHumanTrunk(joints, body);
      laid = { trunk, whole: fit(trunk, trunk.form) };
    }
    return laid;
  };

  test("gives the head the same neck as the trunk", (): void => {
    const { trunk: { neck, way }, whole } = lay();
    const joint: number = way.length - 2;
    const { off, place } = apart(neck.at, (at, turn) => whole.at(joint + at, turn), 0, 1);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}`);
  });

  test("runs the back from the waist to cervicale in one arc", (): void => {
    const { trunk: { form }, whole } = lay();
    const [waist, cervicale]: [number, number] = [form.stations.find(({ section }) => section === "waist")!.place, form.stations.find(({ level }) => level === "cervicale")!.place];
    // Seen from the side, the outline is the outermost point beside the groove of the spine.
    const courses: Readonly<Record<string, (place: number) => number>> = {
      median: (place) => whole.at(place, -90)[2],
      outline: (place) => Math.min(...Array.from({ length: 13 }, (__, i) => whole.at(place, -90 + 5 * i)[2])),
    };
    const found: string[] = Object.entries(courses).flatMap(([name, read]) => {
      const turns: number[] = turnsOf(waist, cervicale, read);
      return turns.length <= 1 ? [] : [`${name} turns at ${turns.map((place) => `${place.toFixed(2)}: ${read(place).toFixed(1)}`).join(", ")}`];
    });
    assert.deepEqual(found, []);
  });

  test("bends at cervicale once, from the back into the nape", (): void => {
    const { trunk: { form }, whole } = lay();
    const cervicale: number = form.stations.find(({ level }) => level === "cervicale")!.place;
    const slopes: number[] = Array.from({ length: Math.floor((form.reach.tip! - cervicale) / 0.05) + 1 }, (__, i) => {
      const [low, high]: AutoMovieVector3Tuple[] = [i, i + 1].map((k) => whole.at(cervicale + 0.05 * (k - 1), -90));
      return (high![2] - low![2]) / (high![1] - low![1]);
    });
    const least: number[] = slopes.map((__, i) => Math.min(...slopes.slice(0, i + 1)));
    // The back leans forward to cervicale and the nape rises straighter. A slope of a tenth is less than six degrees.
    assert.ok(slopes.every((slope, i) => slope - least[i]! <= 0.1), `leans by ${slopes.map((slope) => slope.toFixed(2)).join(" ")}`);
  });

  test("has one waist between the crest of the pelvis and the chest", (): void => {
    const { trunk: { form }, whole } = lay();
    const [crest, chest]: [number, number] = [form.swellings.iliacCrest!.place, form.stations.find(({ section }) => section === "chest")!.place];
    const half = (place: number): number => Math.max(...Array.from({ length: 19 }, (__, i) => whole.at(place, 45 - 5 * i)[0]));
    const turns: number[] = turnsOf(crest, chest, half);
    assert.ok(turns.length <= 1, `turns at ${turns.map((place) => `${place.toFixed(2)}: ${half(place).toFixed(1)}`).join(", ")}`);
  });

  test("carries the outer side of the arm in one arc from the acromion to the middle of the humerus", (): void => {
    const way: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((name) => joints[name]!);
    const { at }: IHumanLimbTube = prepareHumanLimbTube(layHumanShoulder(HUMAN_ARM_FORM, way, body), way, [0, 0, 1], body, undefined, undefined, true);
    const [x, y]: [number, number] = [way[2]![0] - way[1]![0], way[2]![1] - way[1]![1]];
    // Square to the humerus, away from the body.
    const out = (place: number): number => Math.max(...Array.from({ length: 36 }, (__, i) => at(place, 10 * i))
      .map(([px, py]) => ((py - way[1]![1]) * x - (px - way[1]![0]) * y) / Math.hypot(x, y)));
    const turns: number[] = turnsOf(0.95, 1.55, out);
    assert.ok(turns.length <= 1, `turns at ${turns.map((place) => `${place.toFixed(2)}: ${out(place).toFixed(1)}`).join(", ")}`);
  });

  test("keeps the trunk below the neck whatever breadth the neck base tries", (): void => {
    const { trunk, whole } = lay();
    const { stations }: IHumanLimbForm = trunk.form;
    // The section over the chest is the last one that no girth of the neck sizes.
    const chest: number = stations.findIndex(({ section }) => section === "chest");
    // Another trial of the tape moves only the sections from the side neck points on whose two sides the median sets.
    const side: number = stations.find(({ level }) => level === "sideNeck")!.place;
    const trial: IHumanLimbForm = {
      ...trunk.form,
      stations: stations.map((station) => station.place < side || station.median?.front === undefined || station.median.behind === undefined ? station : { ...station, ratio: 0.9 * station.ratio }),
    };
    const { off, place } = apart(whole.at, fit(trunk, trial).at, stations[0]!.place, stations[chest]!.place);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}`);
  });
});
