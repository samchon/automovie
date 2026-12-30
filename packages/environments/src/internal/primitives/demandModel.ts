import type {
  IAutoMoviePartUse,
  IAutoMoviePartSlot,
} from "@automovie/interface";

type Bounds = NonNullable<IAutoMoviePartSlot.IDemand["maxSize"]>;

/**
 * State what a place demands of the part that the caller puts into it, beside what the
 * caller demands of it.
 *
 * Every port, site and control of either is demanded, and the lesser bound of an axis
 * holds. Where the caller names the mount, the part stands by that one. Where both ask for
 * one site or control, the place decides the surface or the unit that it states.
 */
export function demandModel(
  model: IAutoMoviePartUse,
  demand: IAutoMoviePartSlot.IDemand,
): IAutoMoviePartUse {
  // The receiving occurrence owns the finding for a missing use.
  if (!model) return model;
  const own: IAutoMoviePartSlot.IDemand = model.slot?.demand ?? {};
  return {
    ...model,
    slot: {
      ...model.slot,
      demand: {
        ...own,
        ...(own.mount === undefined && demand.mount !== undefined && { mount: demand.mount }),
        ...(demand.ports && { ports: joinRoles(demand.ports, own.ports) }),
        ...(demand.sites && { sites: joinRoles(demand.sites, own.sites) }),
        ...(demand.controls && { controls: joinRoles(demand.controls, own.controls) }),
        ...(demand.maxSize && { maxSize: joinBounds(demand.maxSize, own.maxSize) }),
      },
    },
  };
}

function joinRoles<Asked extends object>(
  place: Readonly<Record<string, Asked>>,
  own: Readonly<Record<string, Asked>> = {},
): Readonly<Record<string, Asked>> {
  return {
    ...own,
    ...Object.fromEntries(
      Object.entries(place).map(([role, asked]) => {
        const stated = Object.entries(asked).filter(([, value]) => value !== undefined);
        return [role, { ...own[role], ...Object.fromEntries(stated) }];
      }),
    ),
  };
}

function joinBounds(place: Bounds, own: Bounds = {}): Bounds {
  const bounds: { -readonly [Axis in keyof Bounds]: Bounds[Axis] } = { ...own };
  for (const axis of ["x", "y", "z"] as const) {
    const [left, right] = [own[axis], place[axis]];
    if (right === undefined) continue;
    bounds[axis] = left === undefined ? right : { operator: "min", left, right };
  }
  return bounds;
}
