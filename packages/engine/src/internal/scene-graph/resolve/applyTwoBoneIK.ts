import {
  IAutoMovieIKDriver,
  IAutoMovieMatrix4,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { blendVector } from "../../animation-channels/blendVector";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { readWorld } from "./readWorld";
import { recompose } from "./recompose";
import { validateInfluence } from "./validateInfluence";

/**
 * Bend a root, mid and tip chain analytically so its tip reaches the goal.
 *
 * The law of cosines places the mid joint in the plane of the pole node, or of
 * the current bend without one. The reach is clamped 1e-5 m inside the
 * annulus of the two bone lengths. Positions and shortest-arc rotations blend
 * by influence, the root keeps its place, and the tip subtree recomposes.
 */
export function applyTwoBoneIK(
  d: IAutoMovieIKDriver,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): void {
  validateInfluence("two-bone IK", d.influence);
  const rootId: string = d.chain[0]!;
  const midId: string = d.chain[1]!;
  const tipId: string = d.chain[2]!;
  const rootM: number[] = readWorld(world, rootId, "two-bone IK root");
  const midM: number[] = readWorld(world, midId, "two-bone IK mid");
  const tipM: number[] = readWorld(world, tipId, "two-bone IK tip");
  const rootP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(rootM);
  const midP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(midM);
  const tipP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(tipM);
  const goalP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(
    readWorld(world, d.goal, "two-bone IK goal"),
  );

  const upper: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    midP,
    rootP,
  );
  const lower: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    tipP,
    midP,
  );
  const l1: number = AutoMovieEngineVector3.length(upper);
  const l2: number = AutoMovieEngineVector3.length(lower);
  if (l1 <= 0)
    throw new Error(
      `world driver two-bone IK upper bone length must be > 0, but was ${l1}`,
    );
  if (l2 <= 0)
    throw new Error(
      `world driver two-bone IK lower bone length must be > 0, but was ${l2}`,
    );

  const toGoal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goalP,
    rootP,
  );
  const goalLen: number = AutoMovieEngineVector3.length(toGoal);
  const reach: number = clamp(
    goalLen,
    Math.abs(l1 - l2) + 1e-5,
    l1 + l2 - 1e-5,
  );
  const dir: IAutoMovieVector3 =
    goalLen < 1e-8
      ? AutoMovieEngineVector3.normalize(upper)
      : AutoMovieEngineVector3.scale(toGoal, 1 / goalLen);

  // Bend plane: from the pole (when one is wired) else the limb's current bend.
  const poleRef: IAutoMovieVector3 =
    d.pole !== null && d.pole.node !== null
      ? AutoMovieEngineVector3.subtract(
          AutoMovieEngineMatrix4.position(
            readWorld(world, d.pole.node, "two-bone IK pole"),
          ),
          rootP,
        )
      : upper;
  let axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(dir, poleRef);
  if (AutoMovieEngineVector3.length(axis) < 1e-8) axis = anyPerp(dir);
  if (d.pole !== null && d.pole.angle !== 0)
    axis = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(dir)(d.pole.angle),
      axis,
    );
  axis = AutoMovieEngineVector3.normalize(axis);

  const cosRoot: number = clamp(
    (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach),
    -1,
    1,
  );
  const bend: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.acos(cosRoot) * 180) / Math.PI,
  );
  const newMid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rootP,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(bend, dir),
      l1,
    ),
  );
  const newTip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rootP,
    AutoMovieEngineVector3.scale(dir, reach),
  );

  const rootDelta: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineVector3.normalize(upper),
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(newMid, rootP),
    ),
  );
  const midDelta: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineVector3.normalize(lower),
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(newTip, newMid),
    ),
  );
  const rootDec: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(rootM);
  const midDec: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(midM);
  const tipDec: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(tipM);
  const t: number = d.influence;

  world.set(
    rootId,
    AutoMovieEngineMatrix4.compose(
      rootP,
      AutoMovieEngineQuaternion.prepareSlerp(
        rootDec.rotation,
        AutoMovieEngineQuaternion.multiply(rootDelta, rootDec.rotation),
      )(t),
      rootDec.scale,
    ),
  );
  world.set(
    midId,
    AutoMovieEngineMatrix4.compose(
      blendVector(midP, newMid, t),
      AutoMovieEngineQuaternion.prepareSlerp(
        midDec.rotation,
        AutoMovieEngineQuaternion.multiply(midDelta, midDec.rotation),
      )(t),
      midDec.scale,
    ),
  );
  world.set(
    tipId,
    AutoMovieEngineMatrix4.compose(
      blendVector(tipP, newTip, t),
      tipDec.rotation,
      tipDec.scale,
    ),
  );
  recompose(tipId, world, localById, childrenById);
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/**
 * Some unit vector perpendicular to `v` (for a straight limb's free bend).
 */
function anyPerp(v: IAutoMovieVector3): IAutoMovieVector3 {
  const c: IAutoMovieVector3 = AutoMovieEngineVector3.cross(v, {
    x: 0,
    y: 1,
    z: 0,
  });
  return AutoMovieEngineVector3.length(c) > 1e-6
    ? AutoMovieEngineVector3.normalize(c)
    : AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(v, { x: 1, y: 0, z: 0 }),
      );
}
