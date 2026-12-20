import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanSkinContours } from "../internal/garment-wearer/prepareHumanSkinContours";
import type { IHumanSomaRig } from "./IHumanSomaRig";
import type { IHumanHm08Measure } from "./IHumanHm08Measure";
import type { ISection } from "./ISection";
import { nearest } from "./nearest";
import { section } from "./section";
import { shoulderOf } from "./shoulderOf";
import { turnHumanSomaAxes } from "./turnHumanSomaAxes";

/**
 * Read the palm from NVIDIA SOMA-X's template, the body whose joints place
 * Human's hand: its skin `c_skin_mid` cut across the line from `LeftHand` to
 * `LeftHandMiddle2` as `measureHumanHm08Body` cuts HM08's arm. The palm is the
 * skin whose heaviest joint is the wrist or a metacarpal, the thumb's
 * (`LeftHandThumb1`) included; the template's palms face down, so each cut's
 * lateral side is the back of the hand.
 *
 * @param rig The template rig.
 * @returns The palm's rows by share of wrist to knuckle III, the share of the
 *   whole hand's depth at knuckle III on its back, and the wrist's girth and
 *   that depth per the reach from the wrist to knuckle III.
 */
export function measureHumanSomaPalm(rig: IHumanSomaRig): IHumanHm08Measure {
  const count: number = rig.points.length / 3;
  const positions: Float64Array = new Float64Array(rig.points.length);
  for (let v: number = 0; v < count; ++v)
    positions.set(turnHumanSomaAxes(
      rig.points[3 * v]! / 100,
      rig.points[3 * v + 1]! / 100,
      rig.points[3 * v + 2]! / 100,
    ), 3 * v);
  const heaviest: string[] = Array.from({ length: count }, (_, v): string => {
    const sums: Map<number, number> = new Map();
    for (let k: number = rig.width * v; k < rig.width * (v + 1); ++k)
      sums.set(rig.influences[k]!, (sums.get(rig.influences[k]!) ?? 0) + rig.shares[k]!);
    let best: number = -1;
    for (const [joint, share] of sums)
      if (best < 0 || share > sums.get(best)!) best = joint;
    return rig.joints[best]?.name ?? "";
  });
  const cutter = (keep: (name: string) => boolean) => {
    const kept: number[] = [];
    for (let i: number = 0; i < rig.triangles.length; i += 3) {
      const corners: number[] = [rig.triangles[i]!, rig.triangles[i + 1]!, rig.triangles[i + 2]!];
      if (corners.every((vertex) => keep(heaviest[vertex]!))) kept.push(...corners);
    }
    return prepareHumanSkinContours({ positions, indices: kept, joints: {} });
  };
  const arm = cutter((name) => /^Left(?:ForeArm|Hand)/u.test(name));
  const palmar = cutter((name) => PALM.has(name));
  const joint = (name: string): AutoMovieVector3Tuple => {
    const found: IHumanSomaRig.IJoint | undefined = rig.joints.find((one) => one.name === name);
    if (!found) throw new Error(`SOMA has no joint ${name}.`);
    return turnHumanSomaAxes(found.position[0] / 100, found.position[1] / 100, found.position[2] / 100);
  };
  const elbow: IAutoMovieVector3 = vector(joint("LeftForeArm"));
  const wrist: IAutoMovieVector3 = vector(joint("LeftHand"));
  const knuckle: IAutoMovieVector3 = vector(joint("LeftHandMiddle2"));

  /** A cut across the line from `from` to `to` at `share`, `x` radial and `y` dorsal. */
  const cutAt = (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    share: number,
    skin: typeof arm,
  ): ISection => {
    const normal: IAutoMovieVector3 = V.normalize(V.subtract(to, from));
    const ahead: IAutoMovieVector3 =
      V.normalize(V.addScaled({ x: 1, y: 0, z: 0 }, normal, -normal.x));
    const side: IAutoMovieVector3 = V.cross(ahead, normal);
    const out: IAutoMovieVector3 = V.scale(side, side.y > 0 ? 1 : -1);
    const point: IAutoMovieVector3 = V.addScaled(from, V.subtract(to, from), share);
    return section(nearest(skin(point, normal).map(({ points }) =>
      points.map((one) => {
        const delta: IAutoMovieVector3 = V.subtract(one, point);
        return { x: V.dot(delta, ahead), y: V.dot(delta, out) };
      }))));
  };
  const reference: number = cutAt(wrist, elbow, 0, arm).girth;
  const whole: ISection = cutAt(wrist, knuckle, 1, arm);
  const reach: number = V.length(V.subtract(knuckle, wrist));
  return {
    // What the rows and the knuckles' depth are per, per the reach from the
    // wrist to knuckle III, so a point of the rig turns into the same shares.
    reach: {
      wristGirth: reference / reach,
      knuckleDepth: (whole.lateral - whole.medial) / reach,
    },
    // Nearer the wrist the forearm's bones, and nearer the knuckles the
    // fingers' bones, carry part of the skin, and the palm's own cut no
    // longer closes around it.
    palm: Object.fromEntries([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((share) => {
      const cut: ISection = cutAt(wrist, knuckle, share, palmar);
      return [String(share), {
        anterior: cut.front / cut.girth,
        lateral: cut.lateral / cut.girth,
        posterior: -cut.back / cut.girth,
        medial: -cut.medial / cut.girth,
        shoulderFront: (shoulderOf(cut, 0, 0, 1, 1) + shoulderOf(cut, 0, 0, 1, -1)) / 2,
        shoulderBack: (shoulderOf(cut, 0, 0, -1, 1) + shoulderOf(cut, 0, 0, -1, -1)) / 2,
        girth: cut.girth / reference,
      }];
    })),
    knuckleDorsal: whole.lateral / (whole.lateral - whole.medial),
  };
}

/** The wrist's and the metacarpals' joints. */
const PALM: ReadonlySet<string> = new Set([
  "LeftHand",
  "LeftHandThumb1",
  "LeftHandIndex1",
  "LeftHandMiddle1",
  "LeftHandRing1",
  "LeftHandPinky1",
]);

function vector([x, y, z]: AutoMovieVector3Tuple): IAutoMovieVector3 {
  return { x, y, z };
}
