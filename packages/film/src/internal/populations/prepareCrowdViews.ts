import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieModelPlace,
  IAutoMovieModelPublication,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISceneReader } from "../reader/ISceneReader";
import type { prepareRidingPlaces } from "../reader/prepareRidingPlaces";
import type { IScenePopulations } from "./IScenePopulations";

/**
 * Prepare how the crowds of a scene are shown at each second of a shot.
 *
 * The compiled crowds stay as they are. Only the members whose seats something can
 * carry are read again: a seat on a placement that a body replaces goes with that
 * body, and any other goes with the riding place that owns its path.
 *
 * @param ownerOf The placement with a body of its own on which a path lies.
 * @param affordancesOf The affordances of a model at rest, which are the anchors of its placement.
 * @param linkOf The link of a body that carries a seat on a placement, or null when it is not one for the whole shot.
 * @param rideLinkOf The same for a path that a riding place owns.
 */
export function prepareCrowdViews(
  crowds: readonly IScenePopulations.IHeld[],
  ownerOf: (path: readonly string[]) => IAutoMovieEnvironment.IPlacement | null,
  affordancesOf: (model: IAutoMovieModelPublication) => readonly IAutoMovieModelPlace[],
  linkOf: (
    path: readonly string[],
    place: IAutoMovieModelPlace | null,
  ) => Pick<IAutoMovieFilmView.ICarrier, "body" | "link"> | null,
  rideLinkOf: (path: readonly string[]) => ReturnType<typeof linkOf>,
): prepareCrowdViews.IPrepared {
  interface ICarrier {
    /** Path of the placement that the body stands for. */
    readonly key: string;
    readonly placementInverse: IAutoMovieRigidTransform;
    readonly link: ReturnType<typeof linkOf>;

    /** The seat on a link of its own, or null for one that goes with the root. */
    readonly site: {
      readonly place: Pick<IAutoMovieModelPlace, "id" | "surface">;
      readonly inverse: IAutoMovieRigidTransform;
    } | null;
  }
  interface IGroup {
    readonly path: IScenePopulations.ISeat["path"];
    readonly carrier: ICarrier | null;
    readonly slots: number[];
  }
  let followsBodies: boolean = false;
  function carrierOf({ path, frame }: IScenePopulations.ISeat): ICarrier | null {
    const placement: IAutoMovieEnvironment.IPlacement | null = ownerOf(path);
    if (placement === null) return null;
    followsBodies = true;
    const [name, ...rest] = path.slice(placement.path.length);
    const place: IAutoMovieModelPlace | undefined =
      name === undefined || rest.length > 0 || placement.model === null
        ? undefined
        : affordancesOf(placement.model).find(({ id }) => id === name);
    return {
      key: JSON.stringify(placement.path),
      placementInverse: AutoMovieGeometryRigidTransform.inverse(placement.frame),
      link: linkOf(placement.path, place ?? null),
      site: place ? {
        place,
        inverse: AutoMovieGeometryRigidTransform.inverse(frame),
      } : null,
    };
  }
  const prepared = crowds.map(({ crowd, riders }) => {
    // Several members of one place, such as those of a lane, move by one motion.
    const groups: Map<string, IGroup> = new Map();
    for (const seat of riders) {
      const key: string = JSON.stringify(seat.path);
      const group: IGroup | undefined = groups.get(key);
      if (group) group.slots.push(seat.slot);
      else groups.set(key, { path: seat.path, carrier: carrierOf(seat), slots: [seat.slot] });
    }
    const ordered = [...groups.values()];
    const carriers: readonly IAutoMovieFilmView.ICarrier[] = ordered.flatMap(
      ({ path, carrier, slots }) => {
        const link: ReturnType<typeof linkOf> = carrier ? carrier.link : rideLinkOf(path);
        return link ? [{ slots, ...link }] : [];
      },
    );
    return { crowd, groups: ordered, carriers };
  });
  return {
    rides: prepared.some(({ groups }) => groups.length > 0),
    read: (second, moved, table) => {
      let bodies: Map<string, ISceneReader.IMoved> | undefined;
      if (followsBodies && moved.length > 0) {
        bodies = new Map();
        for (const item of moved) {
          const key: string = JSON.stringify(item.placement.path);
          if (!bodies.has(key)) bodies.set(key, item);
        }
      }
      function deltaOf({ path, carrier }: IGroup): IAutoMovieRigidTransform | undefined {
        const body: ISceneReader.IMoved | undefined = carrier
          ? bodies?.get(carrier.key)
          : undefined;
        if (!carrier || !body) return table?.deltaForPath(path);
        const at: IAutoMovieRigidTransform | null =
          carrier.site && body.carried(carrier.site.place);
        return at
          ? AutoMovieGeometryRigidTransform.prepareCompose(at)(carrier.site!.inverse)
          : AutoMovieGeometryRigidTransform.prepareCompose(body.root)(carrier.placementInverse);
      }
      return prepared.map(({ crowd, groups, carriers }): IAutoMovieFilmView.IPopulation => {
        // A riding table gives one object for all paths on one place.
        let carried: Map<IAutoMovieRigidTransform, number[]> | undefined;
        for (const group of groups) {
          const delta: IAutoMovieRigidTransform | undefined = deltaOf(group);
          if (!delta) continue;
          carried ??= new Map();
          const slots: number[] | undefined = carried.get(delta);
          if (slots) slots.push(...group.slots);
          else carried.set(delta, [...group.slots]);
        }
        return {
          crowd,
          second,
          carried: carried ? Array.from(carried, ([delta, slots]) => ({ slots, delta })) : [],
          carriers,
        };
      });
    },
  };
}

export namespace prepareCrowdViews {
  export interface IPrepared {
    /** Whether some member needs what moves in the scene. */
    readonly rides: boolean;

    /** The crowds at a second on the clock of the scene. */
    read(
      second: number,
      moved: readonly ISceneReader.IMoved[],
      table: prepareRidingPlaces.IPosedTable | null,
    ): readonly IAutoMovieFilmView.IPopulation[];
  }
}
