import assert from "node:assert/strict";

import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanCanonicalSolids,
  IAutoMovieHumanSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { M_AVERAGE } from "../../internal/test/people/M_AVERAGE";
import { AutoMovieHumanCanonicalBody } from "./AutoMovieHumanCanonicalBody";
import { AutoMovieHumanCanonicalSolids } from "./AutoMovieHumanCanonicalSolids";

/**
 * The solids of a body follow the rings of its joints.
 *
 * Scenarios:
 *
 * 1. A wider head gives wider solids, and the first radius gives the first solids
 *    again.
 * 2. With its waist widened past the ring of the hips, the pelvis is concave
 *    between its floor and the waist and is cut into two solids, while the stock
 *    pelvis and a round limb stay one.
 */
describe("AutoMovieHumanCanonicalSolids", (): void => {
  test("the solids follow the radii of the joints and are cut where they are concave", (): void => {
    const input: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> =
      AutoMovieHumanCanonicalBody.display(
        AutoMovieHumanCanonicalBody.prepare(M_AVERAGE.params, {
          id: "m-average",
          mass: M_AVERAGE.mass,
        }),
      );
    // Human's frame and the canonical frame differ by (x, y, z) -> (z, y, x).
    function reflect(p: readonly number[]): IAutoMovieVector3 {
      return {
        x: p[2]!,
        y: p[1]!,
        z: p[0]!,
      };
    }
    const joints: Map<string, IAutoMovieHumanCanonicalSolids.IJoint> = new Map(
      input.bones.map(
        (
          bone: IAutoMovieHumanBindBone,
        ): [string, IAutoMovieHumanCanonicalSolids.IJoint] => [
          bone.bone,
          {
            parent: bone.parent,
            carrier: "hips",
            position: reflect(bone.position),
            tip: bone.tip === null ? null : reflect(bone.tip),
            radius: bone.radius,
            ...(bone.wristRadius === undefined ? {} : { wristRadius: bone.wristRadius }),
            ...(bone.section === undefined ? {} : { section: bone.section }),
            ...(bone.heel === undefined ? {} : { heel: reflect(bone.heel) }),
            ...(bone.heelMiddle === undefined ? {} : { heelMiddle: reflect(bone.heelMiddle) }),
            ...(bone.heelBreadth === undefined ? {} : { heelBreadth: bone.heelBreadth }),
            ...(bone.ballMiddle === undefined ? {} : { ballMiddle: reflect(bone.ballMiddle) }),
            ...(bone.ballBreadth === undefined ? {} : { ballBreadth: bone.ballBreadth }),
          },
        ],
      ),
    );
    const solids: IAutoMovieHumanCanonicalSolids.ISolid[] =
      AutoMovieHumanCanonicalSolids.build(joints);
    const head: IAutoMovieHumanCanonicalSolids.IJoint = joints.get("head")!;
    joints.set("head", { ...head, radius: head.radius + 0.005 });
    const wider: IAutoMovieHumanCanonicalSolids.ISolid[] =
      AutoMovieHumanCanonicalSolids.build(joints);
    function headExtent(
      pieces: readonly IAutoMovieHumanCanonicalSolids.ISolid[],
    ): number {
      return Math.max(
        ...pieces
          .filter(
            (piece): boolean =>
              piece.id === "head" || piece.id.startsWith("head."),
          )
          .flatMap((piece): number[] =>
            piece.points.map((point): number => point.x + piece.centre.x),
          ),
      );
    }
    assert.ok(
      headExtent(wider) > headExtent(solids),
      "a changed radius widens the next head built from the same map",
    );
    joints.set("head", head);
    assert.deepEqual(AutoMovieHumanCanonicalSolids.build(joints), solids);
    // A waist wider than the hip ring leaves that ring inside the straight run
    // from the pelvis floor to the waist: the run is concave and is cut, while
    // the stock pelvis and a round limb stay one hull.
    const spine: IAutoMovieHumanCanonicalSolids.IJoint = joints.get("spine")!;
    const waisted: IAutoMovieHumanCanonicalSolids.ISolid[] =
      AutoMovieHumanCanonicalSolids.build(
        new Map(joints).set("spine", { ...spine, radius: spine.radius * 1.6 }),
      );
    const pieces = (
      from: readonly IAutoMovieHumanCanonicalSolids.ISolid[],
      bone: string,
    ): string[] =>
      from
        .filter((solid): boolean => solid.id === bone || solid.id.startsWith(`${bone}.`))
        .map((solid): string => solid.id);
    assert.deepEqual(pieces(solids, "hips"), ["hips"]);
    assert.deepEqual(pieces(waisted, "hips"), ["hips.0", "hips.1"]);
    assert.deepEqual(pieces(waisted, "leftLowerLeg"), ["leftLowerLeg"]);
  });
});
