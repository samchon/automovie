import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanLegTrack } from "../../internal/prepared-tracks/prepareHumanLegTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { prepareHumanLimbBeneath } from "../reach-placement/prepareHumanLimbBeneath";

/*
 * The planted feet kept where they stand while the root or the trunk moves over
 * them: one limb track per foot the entry plants, closed on its ankle in the
 * world, or in its support's live frame when it stands on a prop. A foot a part
 * beneath already writes keeps that part's track.
 */
export function prepareHumanPlants(
  context: IAutoMovieMotionHumanActionContext,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedPart {
  const { left, right } = context.entry.feet;
  const feet: readonly IFoot[] = [
    { side: "left", limb: "leftLeg", part: "leftFoot", foot: left },
    { side: "right", limb: "rightLeg", part: "rightFoot", foot: right },
  ];
  return feet
    .filter(
      ({ foot, limb }: IFoot): boolean =>
        foot.planted &&
        !writesLeg(context, limb, start) &&
        prepareHumanLimbBeneath(context, limb)(start) === undefined,
    )
    .reduce(
    (
      part: IAutoMovieMotionHumanPreparedPart,
      planted: IFoot,
    ): IAutoMovieMotionHumanPreparedPart => {
      const { side, foot } = planted;
      const input: IAutoMovieMotionHumanPreparedInput | undefined = support(
        context,
        planted.part,
      );
      const world: IAutoMovieRigidTransform = {
        position: foot.ankle,
        rotation: foot.rotation,
      };
      const local: IAutoMovieRigidTransform =
        input === undefined
          ? world
          : AutoMovieEngineRigidTransform.prepareRelative(
              prepareHumanFrame(context, input.target)().at(0),
            )(world);
      return {
        ...part,
        tracks: [
          ...part.tracks,
          {
            ...prepareHumanLegTrack(context, {
              side,
              keys: [
                {
                  type: "stop",
                  time: start,
                  ankle: local.position,
                  rotation: local.rotation,
                },
              ],
              start,
              end,
            }),
            ...(input === undefined ? {} : { input: input.name }),
          },
        ],
        inputs: [...part.inputs, ...(input === undefined ? [] : [input])],
      };
    },
    prepareHumanPart({}),
  );
}

/* A foot, its leg's channel and its contact's part. */
interface IFoot {
  side: AutoMovieHumanSide;
  limb: "leftLeg" | "rightLeg";
  part: "leftFoot" | "rightFoot";
  foot: IAutoMovieMotionHumanEntryState.IFoot;
}

/*
 * Whether a posture beneath writes a leg at a second.
 */
function writesLeg(
  context: IAutoMovieMotionHumanActionContext,
  limb: IFoot["limb"],
  time: number,
): boolean {
  return (context.beneath ?? []).some(
    (part: IAutoMovieMotionHumanPreparedPart): boolean =>
      part.tracks.some(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "posture" &&
          track.channels.includes(limb) &&
          track.start <= time &&
          time < track.end,
      ),
  );
}

/*
 * The live frame of the prop a foot stands on; none on the ground.
 */
function support(
  context: IAutoMovieMotionHumanActionContext,
  part: IFoot["part"],
): IAutoMovieMotionHumanPreparedInput | undefined {
  const found: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    context.entry.supports.find(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.part === part,
    );
  if (found === undefined || found.support.kind !== "prop") return undefined;
  const target: IAutoMovieMotionFrameTarget =
    found.support.point === undefined
      ? { type: "root", entity: found.support.subject }
      : {
          type: "site",
          entity: found.support.subject,
          site: found.support.point,
        };
  return {
    name: `${part}.${found.support.subject}.${found.support.point ?? "root"}`,
    target,
  };
}
