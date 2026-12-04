import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";

import { REFERENCEStageBayonetArchetype } from "../internal/stage-prop-geometry/REFERENCEStageBayonetArchetype";

/** Public operations for Auto Movie Archetype Stage Bayonet. */
export namespace AutoMovieArchetypeStageBayonet {
  /**
   * Fit an inert socket bayonet to a separately generated musket's muzzle.
   *
   * The blade runs along `+Y` from its shoulder at the origin to the `tip`. The
   * socket tube lies one crank toward `-Z`, behind the shoulder, with its bore
   * sized from the musket's barrel. Its `socket` frame shares the blade's axes
   * and sits on the tube's axis at its front end, so placing it on the musket's
   * `bayonet` frame slides the tube over the muzzle and hangs the blade below
   * the barrel, parallel to it. The `handle` is the tube a hand closes on to
   * draw or fix the bayonet.
   *
   * @param params A generated musket and an optional bayonet id.
   * @returns The bayonet and its model-space contact frames, in metres.
   * @throws {AutoMovieArchetypeRefusal} If the gun is not a generated musket
   *   with a barrel, or the ids coincide.
   */
  export function create(
    params: AutoMovieArchetypeStageBayonet.IParams,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageBayonet.Affordance,
    AutoMovieArchetypeStageBayonet.Dimension
  > {
    const { gun, id = "stageBayonet" }: AutoMovieArchetypeStageBayonet.IParams =
      params;
    if (
      gun.archetype !== "longGun" ||
      gun.name !== AutoMovieArchetypeLongGun.NAMES.musket ||
      id === gun.id
    )
      throw refuse(gun.id);
    const barrel: IAutoMovieModelPart | undefined = gun.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === "barrel",
    );
    const shape: IAutoMovieModelPart["geometry"] | undefined = barrel?.geometry;
    if (
      shape?.type !== "primitive" ||
      (shape.shape.type !== "capsule" && shape.shape.type !== "cylinder") ||
      shape.shape.radius <= 0
    )
      throw refuse(gun.id);
    const bore: number = shape.shape.radius + ESTIMATES.gap;
    const outer: number = bore + ESTIMATES.wall;
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageBayonet.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "stageBayonet",
        { blade: "m", socket: "m", bore: "m" },
        undefined,
      );
    draw.derive("blade", ESTIMATES.blade);
    draw.derive("socket", ESTIMATES.socket);
    draw.derive("bore", 2 * bore);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeStageBayonet.Affordance,
      AutoMovieArchetypeStageBayonet.Dimension
    > = new AutoMovieArchetypeBuilder({
      id,
      name: "socket bayonet stage prop",
      material: "foam",
      draw,
    });

    // Four wall slabs stand for the open tube so its bore stays clear for the muzzle.
    for (const [side, x, z] of [
      ["left", bore + ESTIMATES.wall / 2, -ESTIMATES.crank],
      ["right", -bore - ESTIMATES.wall / 2, -ESTIMATES.crank],
      ["upper", 0, -ESTIMATES.crank - bore - ESTIMATES.wall / 2],
      ["lower", 0, -ESTIMATES.crank + bore + ESTIMATES.wall / 2],
    ] as const)
      builder.box(
        `socket-${side}`,
        x === 0
          ? AutoMovieEngineVector3.create(
              2 * outer,
              ESTIMATES.socket,
              ESTIMATES.wall,
            )
          : AutoMovieEngineVector3.create(
              ESTIMATES.wall,
              ESTIMATES.socket,
              2 * outer,
            ),
        AutoMovieEngineVector3.create(x, -ESTIMATES.socket / 2, z),
        { color: "#8d9096" },
      );
    builder.box(
      "crank",
      AutoMovieEngineVector3.create(ESTIMATES.width / 2, 0.02, ESTIMATES.crank),
      AutoMovieEngineVector3.create(0, -0.01, -ESTIMATES.crank / 2),
      {
        color: "#8d9096",
      },
    );
    builder.convex(
      "blade",
      [
        AutoMovieEngineVector3.create(-ESTIMATES.width / 2, 0, -0.003),
        AutoMovieEngineVector3.create(ESTIMATES.width / 2, 0, -0.003),
        AutoMovieEngineVector3.create(0, 0, 0.006),
        AutoMovieEngineVector3.create(0, ESTIMATES.blade, 0),
      ],
      undefined,
      { color: "#c4c7cc" },
    );

    builder.affordance({
      id: "socket",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, -ESTIMATES.crank),
      ),
      extent: null,
    });
    builder.affordance({
      id: "handle",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          -ESTIMATES.socket / 2,
          -ESTIMATES.crank,
        ),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * outer,
      length: ESTIMATES.socket,
    });
    builder.affordance({
      id: "tip",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, ESTIMATES.blade, 0),
      ),
      extent: null,
    });
    return builder.build(MASS);
  }

  /**
   * The affordance ids. The blade runs along `+Y` from its shoulder at the
   * origin, the socket tube one crank behind it toward `-Z`:
   *
   * - `socket`: the tube's front end on its axis, an unrotated socket sharing the
   *   blade's axes; placed on the musket's `bayonet` frame, it slides the tube
   *   over the muzzle and hangs the blade below the barrel.
   * - `handle`: the socket tube, its whole `socket` length, a handle a hand
   *   closes on in a power grip to draw or fix the bayonet, with `+X` along the
   *   tube and `+Y` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the blade's point at its `blade` length, an unrotated working
   *   surface whose `+Y` runs out along the blade.
   */
  export type Affordance = "socket" | "handle" | "tip";

  /** The blade length, the socket length and the socket's bore diameter, metres. */
  export type Dimension = "blade" | "socket" | "bore";

  /** The separately generated musket the socket fits and the bayonet's own id. */
  export interface IParams {
    /**
     * An `AutoMovieArchetypeLongGun` musket whose barrel the socket slides
     * over.
     */
    gun: ReturnType<typeof AutoMovieArchetypeLongGun.create>;

    /** The bayonet's own id, distinct from the musket's id. */
    id?: string;
  }

  /** The bayonet's estimated proportions, metres. */
  export interface IEstimates {
    /** The blade's length from the shoulder to the tip, metres. */
    blade: number;

    /** The socket tube's length. */
    socket: number;

    /** The offset between the socket's axis and the blade's. */
    crank: number;

    /** The blade's width at the shoulder. */
    width: number;

    /** The socket tube's wall thickness. */
    wall: number;

    /** The clearance between the barrel and the socket's bore. */
    gap: number;
  }

  /**
   * A gallery reference fitted to the default musket.
   *
   * @returns A fresh musket input for standalone bayonet inspection.
   */
  export function REFERENCE(): Readonly<IParams> {
    return REFERENCEStageBayonetArchetype();
  }
}

/*
 * The bayonet's unread proportions, metres: provisional estimates for a Land
 * Pattern socket bayonet until a measured record is read, such as the
 * Smithsonian's socket-bayonet scabbard (NMAH 1050670), whose page refused
 * automated reading on 2026-11-21, or a Royal Armouries socket bayonet.
 */
const ESTIMATES: Readonly<AutoMovieArchetypeStageBayonet.IEstimates> = {
  blade: 0.43,
  socket: 0.1,
  crank: 0.02,
  width: 0.022,
  wall: 0.0015,
  gap: 0.0005,
};

/*
 * Authored mass of the inert stand-in, in kilograms.
 */
const MASS: number = 0.12;

/*
 * Describe a gun the bayonet cannot fit.
 */
function refuse(gunId: string | undefined): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: "stageBayonet",
    axis: "gun",
    value: gunId,
    feasible: null,
    reason:
      "a socket bayonet needs a separate generated musket with a round barrel",
    fix: "supply a createLongGun musket and a distinct bayonet id",
  });
}
