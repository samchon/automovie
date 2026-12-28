import type {
  IAutoMovieEnvironmentModelSource,
  IAutoMoviePartSlot,
} from "@automovie/interface";

type Bounds = NonNullable<IAutoMoviePartSlot.IDemand["maxSize"]>;

/**
 * State what a place demands of the part that the caller puts into it, beside what the
 * caller demands of it.
 *
 * Every port, site and control of either is demanded, and the lesser bound of an axis
 * holds. Where the caller names the mount, the part stands by that one. Where both ask for
 * one site or control, the place decides the surface or the unit that it states. A model
 * that is no part has no public names to demand.
 */
export function demandModel(
  model: IAutoMovieEnvironmentModelSource,
  demand: IAutoMoviePartSlot.IDemand,
): IAutoMovieEnvironmentModelSource {
  if (!("part" in model)) return model;
  const own: IAutoMoviePartSlot.IDemand = model.slot?.demand ?? {};
  return {
    ...model,
    slot: {
      ...model.slot,
      demand: {
        ...demand,
        ...own,
        ...(demand.ports && { ports: joinRoles(own.ports, demand.ports) }),
        ...(demand.sites && { sites: joinRoles(own.sites, demand.sites) }),
        ...(demand.controls && { controls: joinRoles(own.controls, demand.controls) }),
        ...(demand.maxSize && { maxSize: joinBounds(own.maxSize, demand.maxSize) }),
      },
    },
  };
}

function joinRoles<Asked extends object>(
  own: Readonly<Record<string, Asked>> = {},
  place: Readonly<Record<string, Asked>>,
): Readonly<Record<string, Asked>> {
  return {
    ...own,
    ...Object.fromEntries(
      Object.entries(place).map(([role, asked]) => [role, { ...own[role], ...asked }]),
    ),
  };
}

function joinBounds(own: Bounds = {}, place: Bounds): Bounds {
  const bounds: { -readonly [Axis in keyof Bounds]: Bounds[Axis] } = { ...own, ...place };
  for (const axis of ["x", "y", "z"] as const) {
    const [left, right] = [own[axis], place[axis]];
    if (left === undefined || right === undefined) continue;
    bounds[axis] =
      typeof left === "number" && typeof right === "number"
        ? Math.min(left, right)
        : { operator: "min", left, right };
  }
  return bounds;
}
