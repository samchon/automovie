import { AutoMovieEngineLoftTopology } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * Loft topology stitches two rings by phase and caps a ring with a fan whose
 * winding faces away from the loft.
 *
 * Scenarios:
 *
 * 1. A three-vertex lower ring and a two-vertex upper ring are zipped after the
 *    existing indices: the lower ring starts at its least reduced phase across
 *    the seam, and on a phase tie the lower ring advances first.
 * 2. The same ring capped at the bottom and at the top produces fans of opposite
 *    winding.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the phase-ordered zipper, its seam wrap and tie rule, and the opposite cap windings.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the real zipper and cap writers on index lists that already hold entries, observing the exact appended triangles.
 * @evidence contracts/development/testing.md#independent-expectations The expected triangles follow by hand from the declared phases (-pi/2 reduces to 3pi/2) and from apex-current-next and apex-next-current windings.
 */
export function test_engine_geometry_loft_topology(): void {
  const indices: number[] = [90, 91, 92];
  AutoMovieEngineLoftTopology.zipper(
    indices,
    [2, 0, 1],
    [-Math.PI / 2, 0, Math.PI],
    [3, 4],
    [0, Math.PI],
  );
  TestValidator.equals(
    "seam wraps through zero and phase ties advance lower",
    indices,
    [90, 91, 92, 0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 0, 0, 4, 3],
  );

  const caps: number[] = [];
  AutoMovieEngineLoftTopology.cap(caps, [0, 1, 2], 5, false);
  AutoMovieEngineLoftTopology.cap(caps, [0, 1, 2], 6, true);
  TestValidator.equals(
    "bottom and top poles face in opposite winding",
    caps,
    [5, 0, 1, 5, 1, 2, 5, 2, 0, 6, 1, 0, 6, 2, 1, 6, 0, 2],
  );
}
