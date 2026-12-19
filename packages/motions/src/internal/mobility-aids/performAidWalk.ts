import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { bindBySide } from "../layered-action/bindBySide";
import { floorPoint } from "../locomotion/floorPoint";
import type { IAidStation } from "./IAidStation";
import { declareAidStation } from "./declareAidStation";

/**
 * Take hold of an aid, then move its tip and both feet from station to station.
 *
 * The aid's tip is one of the body's supports. Its held prop follows the hand,
 * and it clears the floor by 0.04 m, provisional.
 */
export function performAidWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
): ReturnType<typeof prepare> {
  const { params }: typeof context = context;
  const { prop, origin, stations }: IAutoMovieMotionHumanAidWalk = params;
  const route: readonly IAidStation[] = stations.map((station, index) =>
    declareAidStation(params.kind, station, index + 1),
  );
  const about: IAutoMovieMotionFrameTarget =
    origin === undefined ? { type: "root" } : floorPoint(origin);
  const timing: IAutoMovieMotionHumanPhases.ISequence<string, string> = {
    phases: [
      {
        name: "reach",
        length: { type: "part", of: stations[0]!.duration, share: 0.25 },
        fixed: true,
        event: false,
      },
      ...route.flatMap(({ phases }) => phases),
    ],
    names: {
      [route[0]!.lift]: "aidReady",
      ...Object.fromEntries(
        route.flatMap(({ rest }, index) => [
          ...(stations[index]!.brace === undefined
            ? []
            : [[rest ?? next(index), `aidUnload${index + 1}`]]),
          ...(rest === undefined
            ? []
            : [[next(index), `aidResume${index + 1}`]]),
        ]),
      ),
    },
  };
  // The foot behind trails and the hand on its side holds a one-handed aid.
  return prepare(
    context,
    bindBySide(
      (params.kind === "walker" ? undefined : params.hand) ??
        { type: "stance", foot: "rear" },
      bind,
    ),
  );

  /** The walk with the trailing foot on a side. */
  function bind(trail: AutoMovieHumanSide): IAutoMovieMotionHumanBinding<string, string> {
    const lead: AutoMovieHumanSide = trail === "left" ? "right" : "left";
    return {
      timing,
      operands: [
        AutoMovieMotionHumanBase.support<string>({
          contacts: [
            ...foot(lead, ({ lead: leave }) => leave, ({ trail: land }) => land),
            ...foot(
              trail,
              ({ trail: leave }) => leave,
              ({ rest }, index) => rest ?? next(index),
            ),
            ...windows(
              {
                effector: { type: "held", prop, site: "tip" },
                lift: 0.04,
              },
              { type: "site", entity: prop, site: "tip" },
              ({ lift }) => lift,
              ({ plant }) => plant,
            ),
          ],
          ends: "standing",
        }),
      ],
      groups: [
        params.kind === "walker"
          ? [grip("left", "leftGrip"), grip("right", "rightGrip")]
          : [grip(trail, "grip")],
      ],
    };
  }

  /** The instant after a station and its pause. */
  function next(index: number): string {
    return route[index + 1]?.lift ?? "end";
  }

  /** A hand that closes on the standing aid before it moves. */
  function grip(
    side: AutoMovieHumanSide,
    site: string,
  ): ReturnType<typeof AutoMovieMotionHumanGrip.on<string>> {
    return AutoMovieMotionHumanGrip.on<string>({
      target: { type: "site", entity: prop, site },
      side,
      time: route[0]!.lift,
    });
  }

  /** A foot's plants, one at the entry and one at each station. */
  function foot(
    side: AutoMovieHumanSide,
    leave: (station: IAidStation, index: number) => string,
    land: (station: IAidStation, index: number) => string,
  ): IAutoMovieMotionHumanBase.ISupportContact<string>[] {
    return windows(
      { effector: { type: "foot", side } },
      { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
      leave,
      land,
    );
  }

  /** Plants that carry one entered place from station to station. */
  function windows(
    contact: Pick<
      IAutoMovieMotionHumanBase.ISupportContact<string>,
      "effector" | "lift"
    >,
    entered: IAutoMovieMotionFrameTarget,
    leave: (station: IAidStation, index: number) => string,
    land: (station: IAidStation, index: number) => string,
  ): IAutoMovieMotionHumanBase.ISupportContact<string>[] {
    return [
      { ...contact, end: leave(route[0]!, 0) },
      ...route.map((station, index) => ({
        ...contact,
        target: placed(entered, stations[index]!),
        start: land(station, index),
        ...(route[index + 1] === undefined
          ? {}
          : { end: leave(route[index + 1]!, index + 1) }),
        ...(contact.effector.type === "held" ? loaded(station, index) : {}),
      })),
    ];
  }

  /** The aid's stated share of the weight over both steps of a braced station. */
  function loaded(
    { lead: start, rest }: IAidStation,
    index: number,
  ): Pick<IAutoMovieMotionHumanBase.ISupportContact<string>, "load"> {
    const { brace }: IAutoMovieMotionHumanAidWalk.IStation = stations[index]!;
    return brace === undefined
      ? {}
      : { load: { share: brace.load, start, end: rest ?? next(index) } };
  }

  /** An entered place turned about the walk's origin and moved to a station. */
  function placed(
    of: IAutoMovieMotionFrameTarget,
    { x, z, turn }: IAutoMovieMotionHumanAidWalk.IStation,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: {
        type: "turn",
        of,
        from: about,
        to: {
          type: "offset",
          of: about,
          axes: "world",
          transform: {
            position: { x: 0, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        degrees: turn ?? 0,
      },
      axes: "world",
      transform: {
        position: { x, y: 0, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }
}

const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<string, string>> =
  AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "support", index: 0 },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: { decisive: "aidPlant1", yields: ["head"] },
  });
