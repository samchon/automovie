import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";
import { listRoundContacts } from "./listRoundContacts";

/**
 * Prepare the bearings of fixed contacts and project their support at the requested height.
 *
 * A force and its twist select a prism. Only the cut through it depends on height.
 * A reader of reserves alone keeps the last prism without its load witnesses.
 */
export function prepareRoundSupport(
  contacts: IBearingQuestion["contacts"],
  tolerance: number,
  witnesses: boolean,
): (load: Load) => ILoadRegion {
  const corners: ReturnType<typeof listRoundContacts> = listRoundContacts(
    contacts,
  );
  const props: Balance.ISupportRegionProps = { contacts: corners, tolerance };
  const read = witnesses
    ? Balance.prepareSupportRegion(props)
    : Balance.prepareSupportOutline(props);
  let last: Balance.ISupportOutline | Balance.IUnbalancedSupport | undefined;
  let x: number;
  let y: number;
  let z: number;
  let turn: number;
  return ({ force, twist, height }: Load): ILoadRegion => {
    let region: ReturnType<typeof read>;
    if (
      last && Object.is(turn, twist) && Object.is(x, force.x) &&
      Object.is(y, force.y) && Object.is(z, force.z)
    ) region = last;
    else {
      region = read(force, twist);
      if (!witnesses) {
        x = force.x;
        y = force.y;
        z = force.z;
        turn = twist;
        last = region;
      }
    }
    if (!region.success) return { bears: false, sides: [], corners: [] };
    const least: number = witnesses ? LOADED * V.length(force) : 0;
    return {
      bears: true,
      sides: region.edges.map(({ normal, offset }) => ({
        x: normal.x,
        z: normal.z,
        most: offset - normal.y * height,
      })),
      corners: region.corners.map(({ point, forces }: Corner) => {
        const rise: number = (height - point.y) / force.y;
        const bearers: number[] = [];
        if (witnesses) {
          const loads: readonly Vector[] = forces!();
          for (let i = 0; i < loads.length; ++i) {
            const owner: number = corners[i]!.owner;
            if (owner !== bearers.at(-1) && V.length(loads[i]!) > least) bearers.push(owner);
          }
        }
        return {
          x: point.x + rise * force.x,
          z: point.z + rise * force.z,
          bearers,
        };
      }),
    };
  };
}

type Load = Pick<IBearingQuestion, "force" | "twist" | "height">;

type Corner = Pick<Balance.ISupportRegionCorner, "point"> & Partial<Pick<Balance.ISupportRegionCorner, "forces">>;

/** Share of the whole force below which a contact counts as unloaded, as the search rounds. */
const LOADED: number = 1e-9;
