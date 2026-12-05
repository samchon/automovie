import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieConnectorLanding,
  IAutoMovieVector3,
  type IAutoMovieFog,
  type IAutoMovieRoomVisibility,
  type IAutoMovieRoomVisibilityQuery,
} from "@automovie/interface";

import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";

/** Scene visibility and atmosphere queries. */
export namespace AutoMovieEngineScene {
  /**
   * Decide which logical spaces a camera cannot see.
   *
   * Conservative cell-and-portal culling. Spaces are joined by an opening in a
   * shared boundary, by a connector at every space it stops at, and through the
   * exterior from any space whose envelope has an opening. A boundary opening
   * is a portal even when a door leaf fills it. A space is hidden only when no
   * chain reaches it from the camera's space. Containment is read over leaf
   * spaces; containers above the camera's room are always kept.
   *
   * Nothing is hidden when:
   *
   * - the camera is outside every leaf space;
   * - the camera lies in more than one leaf space;
   * - some leaf space declares no cells. The camera's own room is still
   *   reported when settled, but the camera is never called exterior.
   */
  export function autoMovieRoomVisibility(
    props: IAutoMovieRoomVisibilityQuery,
  ): IAutoMovieRoomVisibility {
    const {
      environment,
      camera,
    }: { environment: IAutoMovieBuiltEnvironment; camera: IAutoMovieVector3 } =
      props;
    const all: string[] = environment.spaces
      .map((space: IAutoMovieBuiltSpace): string => space.id)
      .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    const parents: Set<string> = new Set(
      environment.spaces
        .map((space: IAutoMovieBuiltSpace): string | null => space.parent)
        .flatMap((parent: string | null): string[] =>
          parent === null ? [] : [parent],
        ),
    );
    const leaves: IAutoMovieBuiltSpace[] = environment.spaces.filter(
      (space: IAutoMovieBuiltSpace): boolean => !parents.has(space.id),
    );

    const cellless: string[] = leaves
      .filter(
        (space: IAutoMovieBuiltSpace): boolean =>
          AutoMovieEngineBuiltEnvironment.spaceStatesVolume(space) === false,
      )
      .map((space: IAutoMovieBuiltSpace): string => space.id)
      .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    const containing: string[] = leaves
      .filter((space: IAutoMovieBuiltSpace): boolean =>
        AutoMovieEngineBuiltEnvironment.spaceContainsPoint(space, camera),
      )
      .map((space: IAutoMovieBuiltSpace): string => space.id)
      .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    if (containing.length === 0)
      // With an unknown extent in the building the camera may be standing in it,
      // so "outside every space" is a claim the design does not support. Placement
      // and proof are separate facts and neither is guessed to fill the other in.
      return cellless.length === 0
        ? {
            version: 1,
            camera: null,
            cameraPlacement: "exterior",
            hidden: [],
            visible: all,
            inconclusive:
              "the camera is outside every declared leaf space, so no interior cell can be proved unseen",
          }
        : {
            version: 1,
            camera: null,
            cameraPlacement: "ambiguous",
            hidden: [],
            visible: all,
            inconclusive: `the camera lies in no celled leaf space while leaf space "${cellless[0]!}" declares no cells, so its placement is not determined`,
          };
    if (containing.length > 1)
      return {
        version: 1,
        camera: null,
        cameraPlacement: "ambiguous",
        hidden: [],
        visible: all,
        inconclusive: `the camera lies in ${containing.length} overlapping leaf spaces (${containing.join(", ")}), so its cell is not determined`,
      };

    const origin: string = containing[0]!;
    if (cellless.length !== 0)
      // Placement is settled, the proof is not: an unknown extent anywhere in the
      // building could carry a sight line into any cell.
      return {
        version: 1,
        camera: origin,
        cameraPlacement: "interior",
        hidden: [],
        visible: all,
        inconclusive: `leaf space "${cellless[0]!}" declares no cells, so its extent is unknown and no sight line through it can be ruled out`,
      };
    const reachable: Set<string> = reach(environment, origin);
    return {
      version: 1,
      camera: origin,
      cameraPlacement: "interior",
      hidden: all.filter((id: string): boolean => !reachable.has(id)),
      visible: all.filter((id: string): boolean => reachable.has(id)),
      inconclusive: null,
    };
  }

  /**
   * FogExp2 transmittance at a camera depth in metres.
   *
   * T is `exp(-(density * depth)^2)`. Consumers blend the subject by T and the
   * fog colour by `1 - T`, as the viewer fog does. Depth is camera-forward
   * distance, and the law is even in depth. The result predicts the shader law,
   * not GPU pixels. Absent fog returns one.
   */
  export function sceneFogTransmittance(
    fog: IAutoMovieFog | null | undefined,
    depthMeters: number,
  ): number {
    if (fog === null || fog === undefined) return 1;
    const opticalDepth: number = fog.density * depthMeters;
    return Math.exp(-(opticalDepth * opticalDepth));
  }

  /*
   * The exterior, as a node of the portal graph rather than the absence of one.
   */
  const EXTERIOR: string = " exterior";

  /*
   * Every space kept visible from `origin`.
   *
   * The portal closure runs over cells only, and containers are added at the end.
   * A storey is not something the camera sees THROUGH, it is something a visible
   * room is INSIDE, so it is a consequence of the closure and never a route
   * through it: making a container a routing node would let sight pass between
   * two sealed rooms merely because they share a floor.
   */
  function reach(
    environment: IAutoMovieBuiltEnvironment,
    origin: string,
  ): Set<string> {
    const parentOf: Map<string, string | null> = new Map(
      environment.spaces.map(
        (space: IAutoMovieBuiltSpace): [string, string | null] => [
          space.id,
          space.parent,
        ],
      ),
    );
    const edges: Map<string, Set<string>> = new Map<string, Set<string>>();
    function join(from: string, to: string): void {
      const bucket: Set<string> | undefined = edges.get(from);
      if (bucket === undefined) edges.set(from, new Set([to]));
      else bucket.add(to);
    }
    const openBoundaries: Set<string> = new Set(
      environment.openings.map(
        (opening: IAutoMovieBuiltOpening): string => opening.boundary,
      ),
    );
    for (const boundary of environment.boundaries) {
      if (!openBoundaries.has(boundary.id)) continue;
      // A boundary enclosing exactly one space is that space's envelope, so an
      // opening in it is a window or a door onto the outside.
      if (boundary.spaces.length === 1) {
        join(boundary.spaces[0]!, EXTERIOR);
        join(EXTERIOR, boundary.spaces[0]!);
      } else
        for (const from of boundary.spaces)
          for (const to of boundary.spaces) if (from !== to) join(from, to);
    }
    // A connector is a route between every space it stops at, so it is a portal
    // in both directions for sight even when traversal is declared one-way, and
    // between every pair of its stops rather than only its two ends. A lift
    // passing five floors is one shaft, not five relations, and the storeys it
    // serves in between reach the graph through its landings alone: joining ends
    // only would hide exactly the floors the run exists to serve, while the
    // adjacency query beside this one already answers with them.
    for (const connector of environment.connectors) {
      const stops: string[] = [
        connector.from,
        ...(connector.landings ?? []).map(
          (landing: IAutoMovieConnectorLanding): string => landing.space,
        ),
        connector.to,
      ];
      for (const from of stops)
        for (const to of stops) if (from !== to) join(from, to);
    }

    const reachable: Set<string> = new Set<string>();
    const queue: string[] = [];
    function seed(id: string): void {
      if (reachable.has(id)) return;
      reachable.add(id);
      queue.push(id);
    }
    seed(origin);
    for (let head: number = 0; head < queue.length; ++head) {
      const current: string = queue[head]!;
      for (const next of edges.get(current) ?? []) seed(next);
    }
    reachable.delete(EXTERIOR);
    // A container of a visible cell is visible. Hiding the storey that holds a
    // room the camera can see through a stair would delete the floor the shot
    // stands on, which is the opposite of conservative.
    for (const id of [...reachable]) {
      let ancestor: string | null = parentOf.get(id) ?? null;
      while (ancestor !== null && !reachable.has(ancestor)) {
        reachable.add(ancestor);
        ancestor = parentOf.get(ancestor) ?? null;
      }
    }
    return reachable;
  }
}
