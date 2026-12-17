import type {
  AutoMovieHumanoidBone,
  IAutoMovieGarmentStretchSet,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A horizontal direction and half the distance between its two joints. */
interface ISpan {
  readonly x: number;
  readonly z: number;
  readonly half: number;
}

/**
 * Measure how deep every vertex of a neutral skin lies in each region.
 *
 * A region is a stated combination of half-spaces and strips about the joints,
 * so the depth is the least distance to a bound within a part and the largest
 * over the parts. Vertices that the wearer refuses lie outside.
 *
 * @param reject Receives each joint or proportion the regions cannot stand on.
 * @returns Metres per vertex for each region, positive inside.
 */
export function markGarmentRegions(
  wearer: IAutoMovieGarmentWearer,
  regions: readonly IAutoMovieGarmentStretchSet.IRegion[],
  reject: (path: string, value: unknown, reason: string) => void,
): Float64Array[] | null {
  const { positions, joints, accepts } = wearer;
  const middle = (
    left: AutoMovieHumanoidBone,
    right: AutoMovieHumanoidBone,
  ): (IAutoMovieVector3 & { readonly span: ISpan }) | null => {
    const [a, b] = [left, right].map((name): IAutoMovieVector3 | null => {
      const place: IAutoMovieVector3 | undefined = joints[name];
      if (place && [place.x, place.y, place.z].every(Number.isFinite)) return place;
      reject(`joints.${name}`, place ?? null, "the regions stand on this joint");
      return null;
    });
    if (!a || !b) return null;
    const length: number = Math.hypot(b.x - a.x, b.z - a.z);
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      z: (a.z + b.z) / 2,
      span: { x: (b.x - a.x) / length, z: (b.z - a.z) / length, half: length / 2 },
    };
  };
  const hips = middle("leftUpperLeg", "rightUpperLeg");
  const shoulders = middle("leftUpperArm", "rightUpperArm");
  const knees = middle("leftLowerLeg", "rightLowerLeg");
  if (!hips || !shoulders || !knees) return null;
  const torso: number = shoulders.y - hips.y;
  const leg: number = hips.y - knees.y;
  const proportions = {
    "hip width": hips.span.half, "shoulder width": shoulders.span.half, torso, leg,
  };
  const wrong = Object.entries(proportions).filter(([, value]) => !(value > 0));
  for (const [name, value] of wrong)
    reject("joints", value, `the ${name} of the neutral wearer must be positive`);
  if (wrong.length) return null;

  const spans = { hips: hips.span, shoulders: shoulders.span };
  const level = (height: IAutoMovieGarmentStretchSet.Height): number =>
    "torso" in height ? height.torso * torso : height.leg * leg;
  const lean = { x: (shoulders.x - hips.x) / torso, z: (shoulders.z - hips.z) / torso };
  return regions.map(({ parts }) => Float64Array.from(
    { length: positions.length / 3 },
    (_, i): number => {
      if (accepts && !accepts(i)) return -torso;
      const x: number = positions[3 * i]! - hips.x;
      const y: number = positions[3 * i + 1]! - hips.y;
      const z: number = positions[3 * i + 2]! - hips.z;
      return Math.max(...parts.map(({ frame, bounds }) => {
        const axis: ISpan = spans[frame.axis];
        const rise: number = frame.midline === "torso" ? y : 0;
        const across: number = Math.abs((x - rise * lean.x) * axis.x + (z - rise * lean.z) * axis.z);
        return Math.min(...bounds.map((bound): number => {
          if (bound.type === "within") return bound.width * spans[frame.unit].half - across;
          return bound.type === "above" ? y - level(bound.height) : level(bound.height) - y;
        }));
      }));
    },
  ));
}
