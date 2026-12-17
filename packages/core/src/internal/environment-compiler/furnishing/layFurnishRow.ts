import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { measureEnvironmentMargin } from "../measureEnvironmentMargin";
import type { IFurnishBox } from "./IFurnishBox";
import type { IFurnishFloor } from "./IFurnishFloor";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishRow } from "./IFurnishRow";
import { findFurnishFaults } from "./findFurnishFaults";

/**
 * Stand the groups of a row in the first slots that are free.
 *
 * The slots, their order and the count that fits are those of
 * `placeFurnishRoomGrid` of automovie `aae68a6b2c` (`room-furnishing`): they step
 * one group and one aisle from the corner, along `+X` first, and a slot holds the
 * group's whole box with an aisle to the walls. A group takes the first slot
 * after the one before it.
 *
 * @param row The row.
 * @param moved Its pieces that stand elsewhere, by name.
 * @param others Everything that stands already; the moved pieces are among it.
 * @param floor The room's floor.
 * @param report Takes the finding on a count that does not fit.
 * @returns The groups' pieces, each group in stated order.
 */
export function layFurnishRow(
  { stated, group }: IFurnishRow,
  moved: ReadonlyMap<string, IFurnishPlaced>,
  others: readonly IFurnishPlaced[],
  floor: IFurnishFloor,
  report: (finding: IEnvironmentFinding) => void,
): IFurnishPlaced[] {
  const { aisle, count } = stated;
  const box: IFurnishBox = bound(group.flatMap(({ area }) => area));
  const room: IFurnishBox = bound(floor.rings[0]!);
  const columns: number = fit(
    room.maxX - room.minX - aisle,
    box.maxX - box.minX + aisle,
  );
  const rows: number = fit(
    room.maxZ - room.minZ - aisle,
    box.maxZ - box.minZ + aisle,
  );
  const placed: IFurnishPlaced[] = [];
  let slot: number = 0;
  for (let number: number = 1; number <= count; ++number) {
    const names: ReadonlyMap<string, string> = new Map(
      group.map(({ name }): [string, string] => [
        name,
        `${stated.id}-${number}/${name}`,
      ]),
    );
    const missing: IFurnishPlaced[] = group.filter(
      ({ name }): boolean => !moved.has(names.get(name)!),
    );
    let stood: IFurnishPlaced[] | null = missing.length === 0 ? [] : null;
    for (; stood === null && slot < columns * rows; ++slot)
      stood = stand(slot, missing, names);
    if (stood === null) {
      const fits: number = number - 1;
      report({
        kind: "parameter",
        axis: `rows.${stated.id}.count`,
        value: count,
        reason: `${fits} of ${count} groups of "${stated.id}" fit in the room`,
        fix:
          fits === 0
            ? "take a larger room, a smaller group or a narrower aisle"
            : `state ${fits} or fewer, or take a larger room or a narrower aisle`,
        feasible:
          fits === 0
            ? { kind: "alternatives", values: [] }
            : { kind: "range", minimum: 1, maximum: fits, unit: "" },
      });
      return placed;
    }
    for (const { name } of group) {
      const own: IFurnishPlaced | undefined =
        moved.get(names.get(name)!) ??
        stood.find((piece): boolean => piece.name === names.get(name));
      placed.push(own!);
    }
  }
  return placed;

  /** The missing pieces in a slot, or null when one of them cannot stand. */
  function stand(
    at: number,
    missing: readonly IFurnishPlaced[],
    names: ReadonlyMap<string, string>,
  ): IFurnishPlaced[] | null {
    const left: number =
      room.minX + aisle + (at % columns) * (box.maxX - box.minX + aisle);
    const back: number =
      room.minZ +
      aisle +
      Math.floor(at / columns) * (box.maxZ - box.minZ + aisle);
    const x: number = left - box.minX;
    const z: number = back - box.minZ;
    const held: IAutoMoviePlanarPoint[] = [
      { x: box.minX + x - aisle, y: box.minZ + z - aisle },
      { x: box.maxX + x + aisle, y: box.minZ + z - aisle },
      { x: box.maxX + x + aisle, y: box.maxZ + z + aisle },
      { x: box.minX + x - aisle, y: box.maxZ + z + aisle },
    ];
    if (measureEnvironmentMargin(held, floor.rings) < -ENVIRONMENT_TOUCH)
      return null;
    const shift = (area: IEnvironmentTaken["area"]): IAutoMoviePlanarPoint[] =>
      area.map((point) => ({ x: point.x + x, y: point.y + z }));
    const pieces: IFurnishPlaced[] = missing.map(
      (piece): IFurnishPlaced => ({
        ...piece,
        name: names.get(piece.name)!,
        frame: {
          ...piece.frame,
          translation: {
            x: piece.frame.translation.x + x,
            y: piece.frame.translation.y,
            z: piece.frame.translation.z + z,
          },
        },
        area: shift(piece.area),
        free: piece.free.map(
          (space): IEnvironmentTaken => ({ ...space, area: shift(space.area) }),
        ),
        rests: piece.rests.map((name): string => names.get(name)!),
        // A moved piece no longer stands over the one that reached under it.
        under:
          piece.under === null || moved.has(names.get(piece.under)!)
            ? null
            : names.get(piece.under)!,
      }),
    );
    // A moved piece already stands among the others, and a group before this one
    // keeps its free floor too.
    const standing: IFurnishPlaced[] = [...others];
    for (const piece of [...placed, ...pieces]) {
      if (moved.has(piece.name)) continue;
      if (
        pieces.includes(piece) &&
        findFurnishFaults(piece, standing, floor).length !== 0
      )
        return null;
      standing.push(piece);
    }
    return pieces;
  }
}

/** How many steps fit in a length, each a piece and the aisle after it. */
function fit(length: number, step: number): number {
  return Math.max(0, Math.floor((length + ENVIRONMENT_TOUCH) / step));
}

function bound(points: readonly IAutoMoviePlanarPoint[]): IFurnishBox {
  const x: number[] = points.map((point): number => point.x);
  const z: number[] = points.map((point): number => point.y);
  return {
    minX: Math.min(...x),
    maxX: Math.max(...x),
    minZ: Math.min(...z),
    maxZ: Math.max(...z),
  };
}
