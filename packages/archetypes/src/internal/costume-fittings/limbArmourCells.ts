import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { UP } from "../world-axes/UP";
import { ZERO } from "../world-axes/ZERO";
import { boxArmourCell } from "./boxArmourCell";
import { minimumDistanceArmourCell } from "./minimumDistanceArmourCell";
import { radialArmourCell } from "./radialArmourCell";
import type { IArmourProfileProfile } from "./IArmourProfileProfile";
import type { IArmourProfileCell } from "./IArmourProfileCell";

/**
 * Hollow forearm/shank guards and a cuff with a coarse mitten/thumb defense.
 *
 * A hand's sole radius input is its cuff's forearm radius, not an invented palm
 * or thumb measurement. The hand regions use explicit coarse envelope fractions
 * and one rigid piece; their proportions are not specimen-exact anatomy.
 * Unfitted elliptical guards/cuffs share one inner scale, retaining a minimum
 * authored normal gauge instead of claiming uniform specimen thickness.
 */
export function limbArmourCells(
  profile: IArmourProfileProfile,
): readonly IArmourProfileCell[] {
  const cells: IArmourProfileCell[] = [];
  const prepared: (IArmourProfileCell | undefined)[] = [];
  const rx: number = profile.outer.x / 2;
  const rz: number = profile.outer.z / 2;
  const half: number = profile.outer.y / 2;
  const t: number = profile.wall;
  const cavity: number | undefined = profile.fitted
    ? profile.inner.x / 2
    : undefined;
  const count: number = 16;
  const end: number = profile.kind === "gauntlet" ? -half / 3 : half;
  const prefix: string = profile.kind === "gauntlet" ? "cuff" : "guard";
  const centre: IAutoMovieVector3 = ZERO;
  const lattice: (readonly IAutoMovieVector3[])[] = [];
  for (
    let canonical: number = 0;
    canonical < (profile.fitted ? 1 : count / 2);
    canonical++
  ) {
    const a: number = (2 * Math.PI * canonical) / count;
    const b: number = (2 * Math.PI * (canonical + 1)) / count;
    lattice[canonical] = [
      point(a, -half),
      point(a, end),
      point(b, end),
      point(b, -half),
    ];
  }
  const minimum: number | undefined = profile.fitted
    ? undefined
    : minimumDistanceArmourCell(lattice, centre);
  for (let index: number = 0; index < count; index++) {
    const canonical: number = profile.fitted ? 0 : index % (count / 2);
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP)(
        (-360 * (index - canonical)) / count,
      );
    if (prepared[canonical] === undefined) {
      const cell: IArmourProfileCell = radialArmourCell(
        prefix,
        lattice[canonical]!,
        centre,
        t,
        cavity,
        "axis",
        minimum,
      );
      prepared[canonical] = {
        ...cell,
        prepared: AutoMovieArchetypeConvexCell.of(cell.points),
      };
    }
    cells.push({
      ...prepared[canonical]!,
      id: `${prefix}-${index}`,
      rotation,
    });
  }
  if (profile.kind === "gauntlet") {
    hand("mitten", -rx, rx / 2, -half / 3, half, -rz, rz);
    hand("thumb", rx / 2, rx, -half / 3, half / 3, -rz / 2, rz / 2);
    if (profile.model === "met23256")
      return cells.map(
        (cell: IArmourProfileCell): IArmourProfileCell =>
          cell.id.startsWith("cuff")
            ? cell
            : {
                id: cell.id,
                points: cell.points.map(
                  (p: IAutoMovieVector3): IAutoMovieVector3 => ({
                    ...p,
                    x: -p.x,
                  }),
                ),
              },
      );
  }
  return cells;

  /**
   * Exact named outer ellipse; quadrants retain the original measured extrema.
   */
  function point(angleValue: number, y: number): IAutoMovieVector3 {
    return { x: rx * Math.cos(angleValue), y, z: rz * Math.sin(angleValue) };
  }

  /**
   * Five disjoint rectangular walls leave a real cuff-side opening.
   */
  function hand(
    id: string,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): void {
    cells.push(
      boxArmourCell(
        `${id}-front`,
        { x: x0, y: y0, z: z1 - t },
        { x: x1, y: y1, z: z1 },
      ),
      boxArmourCell(
        `${id}-back`,
        { x: x0, y: y0, z: z0 },
        { x: x1, y: y1, z: z0 + t },
      ),
      boxArmourCell(
        `${id}-left`,
        { x: x0, y: y0, z: z0 + t },
        { x: x0 + t, y: y1, z: z1 - t },
      ),
      boxArmourCell(
        `${id}-right`,
        { x: x1 - t, y: y0, z: z0 + t },
        { x: x1, y: y1, z: z1 - t },
      ),
      boxArmourCell(
        `${id}-tip`,
        { x: x0 + t, y: y1 - t, z: z0 + t },
        { x: x1 - t, y: y1, z: z1 - t },
      ),
    );
  }
}
