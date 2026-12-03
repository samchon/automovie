import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";
import { HumanPrehension } from "./HumanPrehension";

/*
 * Time the loaded placement and the reverse of the empty-hand exit.
 */
export function putDownTravel(
  context: IAutoMovieMotionHumanActionContext,
  entry: IAutoMovieRigidTransform,
  rest: IAutoMovieRigidTransform,
  home: IAutoMovieRigidTransform,
  setback: number,
  mouth?: IAutoMovieVector3,
  route?: putDownTravel.IRoute,
): putDownTravel.ITravel {
  function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b));
  }
  function transport(
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
    duration: number,
    finalStretch: number,
  ): IAutoMovieMotionHumanPrehension.ITransport {
    return HumanPrehension.prepareTransport(
      from.position,
      to.position,
      { x: 0, y: -1, z: 0 },
      finalStretch,
      { from: from.rotation, to: to.rotation },
      duration,
    );
  }
  const nominal: ReturnType<typeof prepareHumanTimingAimed> =
    prepareHumanTimingAimed(0);
  const opening: IAutoMovieRigidTransform =
    mouth === undefined ? rest : { position: mouth, rotation: rest.rotation };
  if (route !== undefined) {
    function frame(offset: IAutoMovieVector3): IAutoMovieRigidTransform {
      return {
        position: AutoMovieEngineVector3.add(rest.position, offset),
        rotation: rest.rotation,
      };
    }
    const openings: readonly IAutoMovieRigidTransform[] = [
      ...route.approach.map(frame),
      opening,
      ...route.insertion.map(frame),
      rest,
    ];
    const first: IAutoMovieRigidTransform = openings[0]!;
    const along: IAutoMovieMotionHumanPrehension.ITransport[] = openings
      .slice(1)
      .map(
        (
          to: IAutoMovieRigidTransform,
          index: number,
        ): IAutoMovieMotionHumanPrehension.ITransport => {
          const from: IAutoMovieRigidTransform = openings[index]!;
          return transport(
            from,
            to,
            HumanPrehension.carry(distance(from.position, to.position)),
            0,
          );
        },
      );
    const approach: number = HumanPrehension.duration(
      context.skill,
      context.random("place"),
      distance(entry.position, first.position),
      0,
    );
    const withdraw: number = nominal(distance(home.position, first.position));
    return {
      carry: joinRoute([transport(entry, first, approach, 0), ...along]),
      retreat: joinRoute([transport(home, first, withdraw, 0), ...along]),
      aperture: along
        .slice(0, route.approach.length)
        .reduce(
          (
            sum: number,
            span: IAutoMovieMotionHumanPrehension.ITransport,
          ): number => sum + span.duration,
          approach,
        ),
      free: { carry: approach, retreat: withdraw },
    };
  }

  const approach: number = HumanPrehension.duration(
    context.skill,
    context.random("place"),
    distance(entry.position, opening.position),
    0,
  );
  const back: number = nominal(distance(home.position, opening.position));
  if (mouth === undefined)
    return {
      carry: transport(entry, rest, approach, setback),
      retreat: transport(home, rest, back, setback),
    };

  // An aligned hand enters and leaves along the same straight corridor.
  const insertion: IAutoMovieMotionHumanPrehension.ITransport = transport(
    opening,
    rest,
    HumanPrehension.carry(distance(mouth, rest.position)),
    0,
  );
  function join(
    first: IAutoMovieMotionHumanPrehension.ITransport,
  ): IAutoMovieMotionHumanPrehension.ITransport {
    return {
      duration: first.duration + insertion.duration,
      wrist: (t: number): IAutoMovieVector3 =>
        t < first.duration
          ? first.wrist(t)
          : insertion.wrist(t - first.duration),
      turn: (t: number): IAutoMovieRigidTransform["rotation"] =>
        t < first.duration
          ? first.turn(t)
          : insertion.turn(t - first.duration),
    };
  }
  return {
    carry: join(transport(entry, opening, approach, 0)),
    retreat: join(transport(home, opening, back, 0)),
    aperture: approach,
    free: { carry: approach, retreat: back },
  };
}

/*
 * The loaded and unloaded transports and the aperture's clock.
 */
export namespace putDownTravel {
  /*
   * Seat-relative waypoint offsets in world metres, in travel order.
   */
  export interface IRoute {
    /*
     * Optional stops before the compulsory aperture.
     */
    approach: readonly IAutoMovieVector3[];
    /*
     * Optional stops between the aperture and seat.
     */
    insertion: readonly IAutoMovieVector3[];
  }

  /*
   * The two paths and optional aperture crossing.
   */
  export interface ITravel {
    /*
     * From the displayed entry wrist to the resting wrist.
     */
    carry: IAutoMovieMotionHumanPrehension.ITransport;
    /*
     * From the hanging wrist to the resting wrist, sampled backward on exit.
     */
    retreat: IAutoMovieMotionHumanPrehension.ITransport;
    /*
     * Seconds from entry to the aperture when specified.
     */
    aperture?: number;

    /*
     * The free transports of an aperture's passage when one is specified:
     * the carry's from the entry wrist to the passage's first fixed stop (its
     * first approach stop, else the opening) and the retreat's between the
     * hanging wrist and that stop. Only the passage between them is a route
     * the hand must keep.
     */
    free?: IFree;
  }

  /*
   * Seconds of an aperture passage's two free transports (`ITravel.free`).
   */
  export interface IFree {
    /*
     * The carry's, from its start.
     */
    carry: number;

    /*
     * The retreat's, before its end, sampled backward on exit.
     */
    retreat: number;
  }
}

/*
 * Read the active minimum-jerk span on the local clock of the whole path.
 */
function joinRoute(
  spans: readonly IAutoMovieMotionHumanPrehension.ITransport[],
): IAutoMovieMotionHumanPrehension.ITransport {
  const duration: number = spans.reduce(
    (sum: number, span: IAutoMovieMotionHumanPrehension.ITransport): number =>
      sum + span.duration,
    0,
  );
  const last: IAutoMovieMotionHumanPrehension.ITransport =
    spans[spans.length - 1]!;
  function active(t: number): IActiveSpan {
    let local: number = t;
    for (const span of spans) {
      if (local < span.duration) return { span, local };
      local -= span.duration;
    }
    return { span: last, local: last.duration };
  }
  return {
    duration,
    wrist: (t: number): IAutoMovieVector3 => {
      const { span, local }: IActiveSpan = active(t);
      return span.wrist(local);
    },
    turn: (t: number): IAutoMovieRigidTransform["rotation"] => {
      const { span, local }: IActiveSpan = active(t);
      return span.turn(local);
    },
  };
}
/*
 * The route segment active at a path second and the second on its own clock.
 */
interface IActiveSpan {
  /*
   * The active segment.
   */
  span: IAutoMovieMotionHumanPrehension.ITransport;

  /*
   * Seconds since that segment began.
   */
  local: number;
}
