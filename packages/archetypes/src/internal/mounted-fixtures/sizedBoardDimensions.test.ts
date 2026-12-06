import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeBoard } from "../../architecture/AutoMovieArchetypeBoard";
import { sizedBoardDimensions } from "./sizedBoardDimensions";

const INCH: number = 0.0254;

/** Assert one size reads the given height and width, in inches. */
function reads(size: AutoMovieArchetypeBoard.Size, height: number, width: number): void {
  const drawn = sizedBoardDimensions([size])[size];
  assert.ok(drawn?.height !== undefined && drawn.width !== undefined, size);
  assert.ok(Math.abs(drawn.height - height * INCH) <= 1e-12, `${size} height ${drawn.height}`);
  assert.ok(Math.abs(drawn.width - width * INCH) <= 1e-12, `${size} width ${drawn.width}`);
}

test("reads each size's height and width in inches, in the order given", (): void => {
  assert.deepEqual(Object.keys(sizedBoardDimensions(["4x8ft", "48-15/32x96-17/32"])), ["4x8ft", "48-15/32x96-17/32"]);
  // A Claridge 4 x 8 ft board, and Ghent M1's 48 15/32 x 96 17/32 in.
  reads("4x8ft", 48, 96);
  reads("48-15/32x96-17/32", 48.46875, 96.53125);
});

test("names every size by its height and width", (): void => {
  // Each name reads height x width, in feet.
  reads("2x3ft", 24, 36);
  reads("3x5ft", 36, 60);
  reads("4x16ft", 48, 192);
});
