import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_BONES } from "../quadruped-anatomy/QUADRUPED_BODY_CONSTANTS";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IBoneTree } from "../part-templates/IBoneTree";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { domedRod } from "../part-templates/domedRod";
import { roundRod } from "../part-templates/roundRod";
import type { IQuadrupedJointRanges } from "../quadruped-anatomy/IQuadrupedJointRanges";
import { QUADRUPED_BONE_JOINTS } from "../quadruped-anatomy/QUADRUPED_BONE_JOINTS";
import { QUADRUPED_LIMB_PLACES } from "../quadruped-anatomy/QUADRUPED_LIMB_PLACES";
import { ANIMAL_FLESH_DENSITY } from "./ANIMAL_FLESH_DENSITY";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { QUADRUPED_RUMP_LEAN } from "./QUADRUPED_RUMP_LEAN";
import { declareQuadrupedAxes } from "./declareQuadrupedAxes";

type Measure = IStandingBodies.Measure;

/**
 * One limb from the trunk or the hindquarters down to its sole, with the shoulder blade of a
 * fore limb. `+Y` of every bone runs down its bar and `+Z` points to the animal's back.
 *
 * Each bar above the digit ends round, as a joint's condyles do, and the digit keeps its flat
 * end, whose lowest point stands on the floor.
 */
export function declareQuadrupedLimbBones(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  figure: IQuadrupedFigure,
  { joints, ranges, material, footMaterial }: IQuadrupedPartInput,
): IBoneTree["bones"] {
  const { across, end, blade, side } = QUADRUPED_LIMB_PLACES[limb];
  const names = QUADRUPED_BONES[limb];
  const { height, bars, rim } = figure[end];
  const { barrel, scapula } = figure;
  const track: Measure = MEASURE.times(across, figure.track);
  const shoulders: Measure = MEASURE.times(0.5, barrel.trunk);
  const coat = material !== undefined ? { material } : {};
  const axes = (
    bone: Exclude<AutoMovieArchetypeQuadrupedBody.Bone, "trunk">,
    lean: Measure,
    above: Measure,
  ): IBoneTree.IBone["axes"] => {
    const right: boolean = across < 0;
    const own = ranges?.[bone];
    const mirrored = (
      stated: IQuadrupedJointRanges["twist"] | undefined,
    ): IQuadrupedJointRanges["twist"] | undefined =>
      stated !== undefined && right
        ? { least: scaled(-1, stated.most), most: scaled(-1, stated.least) }
        : stated;
    // An author states a right joint's range in the axes of the left one.
    const [abduction, twist] = [mirrored(own?.abduction), mirrored(own?.twist)];
    return declareQuadrupedAxes(
      figure.directions,
      bone,
      right,
      {
        ...joints[QUADRUPED_BONE_JOINTS[bone][0]],
        ...(own?.flexion !== undefined ? { flexion: own.flexion } : {}),
        ...(abduction !== undefined ? { abduction } : {}),
        ...(twist !== undefined ? { twist } : {}),
      },
      lean,
      above,
    );
  };

  /** Where the uppermost bar hangs. */
  const hung: Pick<IBoneTree.IBone, "parent" | "at" | "turn"> = blade === null
    ? {
        parent: "hindquarters",
        at: [track, 0, MEASURE.less(height, barrel.axis)],
        turn: { turns: [{ axis: "x", degrees: MEASURE.less(bars[0].lean, QUADRUPED_RUMP_LEAN) }] },
      }
    : {
        parent: blade,
        at: [track, scapula.length, 0],
        turn: { turns: [{ axis: "x", degrees: MEASURE.less(bars[0].lean, scapula.lean) }] },
      };

  const [upper, lower, , digit] = bars;
  /** Where the limb bears when the animal kneels or lies, on the condyle of the bar above. */
  const rest = (
    radius: Measure,
    to: "front" | "back",
  ): IStandingBodies.ISite => ({
    at: [0, 0, MEASURE.times(to === "front" ? -1 : 1, radius)],
    turn: to === "front" ? PART_FRAMES.Y_TO_NEG_Z : PART_FRAMES.Y_TO_POS_Z,
    holds: {},
    surface: { type: "point" },
  });
  const sites: readonly IBoneTree.IBone["sites"][] = [
    undefined,
    end === "hind" ? { [`${side}Stifle`]: rest(upper.radius, "front") } : undefined,
    end === "hind"
      ? { [`${side}Hock`]: rest(lower.radius, "back") }
      : { [`${side}Carpus`]: rest(lower.radius, "front") },
    {
      [limb]: {
        at: [0, digit.length, MEASURE.times(rim, digit.radius)],
        turn: {
          turns: [
            { axis: "x", degrees: MEASURE.times(-1, digit.lean) },
            { axis: "z", degrees: 180 },
          ],
        },
        holds: {},
        surface: { type: "point" },
        ...(footMaterial !== undefined ? { material: footMaterial } : {}),
      },
      // Gripped round the pastern to hold the foot up.
      [`${limb}Hoof`]: {
        at: [0, MEASURE.times(0.5, digit.length), 0],
        turn: across > 0
          ? SITE_FRAMES.OUT_POS_X_ALONG_POS_Y
          : SITE_FRAMES.OUT_NEG_X_ALONG_POS_Y,
        holds: { turnX: { type: "open" } },
        surface: { type: "span", length: digit.length, radius: digit.radius },
      },
    },
  ];
  const bones: [string, IBoneTree.IBone][] = names.map((name, k) => {
    const bar: IQuadrupedFigure.IBar = bars[k]!;
    const above: Measure = k > 0
      ? bars[k - 1]!.lean
      : blade === null ? QUADRUPED_RUMP_LEAN : scapula.lean;
    const own: IBoneTree.IBone["sites"] = sites[k];
    const foot: boolean = k === 3;
    return [
      name,
      {
        ...(k === 0
          ? hung
          : {
              parent: names[k - 1]!,
              at: [0, bars[k - 1]!.length, 0] as const,
              turn: { turns: [{ axis: "x", degrees: MEASURE.less(bar.lean, above) }] },
            }),
        axes: axes(name, bar.lean, above),
        solids: {
          bar: {
            shape: foot
              ? roundRod(bar.length, bar.radius)
              : domedRod(bar.length, bar.radius),
            ...(foot && footMaterial !== undefined ? { material: footMaterial } : coat),
            weight: { type: "density", kgPerM3: ANIMAL_FLESH_DENSITY },
            ...(foot ? { drawing: ROUND_DRESSES.bar } : {}),
          },
        },
        ...(own !== undefined ? { sites: own } : {}),
      },
    ];
  });
  if (blade === null) return Object.fromEntries(bones);

  // The blade turns about a point above and behind the shoulder joint, in the median plane,
  // and its bar stays inside the trunk in any posture.
  return Object.fromEntries([
    [
      blade,
      {
        parent: "trunk",
        basis: { at: [0, height, shoulders], turn: { turns: [{ axis: "x", degrees: scapula.lean }] } },
        at: [0, MEASURE.times(-1, scapula.length), 0],
        axes: axes(blade, scapula.lean, 0),
        solids: {
          bar: {
            shape: roundRod(MEASURE.times(0.5, scapula.length), scapula.radius),
            ...coat,
            weight: { type: "drawing" },
          },
        },
      } satisfies IBoneTree.IBone,
    ],
    ...bones,
  ]);
}
