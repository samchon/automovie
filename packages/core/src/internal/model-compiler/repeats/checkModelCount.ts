/**
 * Check how many copies a repeat makes.
 *
 * The least is that of `PolarLocations` and `GridLocations` of build123d
 * `fce780c8c0` (`src/build123d/build_common.py`), and the most that of
 * `placements_on_path` of FreeCAD `a0659e0f9d`
 * (`src/Mod/Draft/draftobjects/patharray.py`).
 *
 * @throws {Error} If it is no whole number from 1 to 10,000.
 */
export function checkModelCount(count: number | undefined): number {
  if (count === undefined) throw new Error("its course asks for a count");
  if (!(Number.isSafeInteger(count) && count >= 1 && count <= 10_000))
    throw new Error(`it cannot make ${count} copies, only 1 to 10,000`);
  return count;
}
