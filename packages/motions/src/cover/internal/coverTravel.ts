import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCover,
  IAutoMovieMotionHumanCoverSidle,
  IAutoMovieMotionHumanCoverWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { coverWall } from "./coverWall";

/*
 * Travel along a staged wall in cover: a sidle steps sideways along the face
 * with the back or chest a set gap from it, and a window passage walks along a
 * window's wall crouched so the head stays below its sill. Both are the
 * ordinary walk on a lane parallel to the face; the window passage lowers the
 * pelvis and pitches the trunk while the head is within the window's width, and
 * refuses a sill the crouch cannot get under.
 */
export namespace coverTravel {
  /*
   * Sidle along a wall's face.
   * Parameter context: The action's context.
   * Parameter p: The sidle.
   * Returns: The walk along the lane.
   * If the stop lies beyond the face's ends.
   */
  export function sidle(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCover.IParams>,
    p: IAutoMovieMotionHumanCoverSidle,
  ): IAutoMovieMotionHumanPrepared {
    const face: coverWall.IFace = coverWall.read(context, p.wall, p.face);
    if (Math.abs(p.along) > face.half)
      throw coverWall.refusal(
        "along",
        p.along,
        "the stop is beyond the wall's ends",
      );
    const offset: IAutoMovieMotionHumanDefault.INumbered | undefined =
      p.offset === undefined
        ? AutoMovieMotionHumanDefaults.number(context, { key: "cover.offset" })
        : undefined;
    const gap: number =
      (p.offset ?? offset!.value) + context.body.measure.chestDepth / 2;
    // The walk sidles straight from where the body stands to the stop on
    // the lane: a leg onto the lane first would be a step of a few
    // centimetres, too short to step.
    const away: number = yawOf(face.normal);
    const yaw: number = p.against === "chest" ? away + 180 : away;
    return travel(
      context,
      {
        target: world(lane(face, gap, p.along)),
        facing: { type: "yaw", yaw },
        arrivalFacing: "path",
        pace: "slow",
      },
      offset === undefined ? [] : [offset.use],
    );
  }

  /*
   * Pass a window crouched below its sill.
   * Parameter context: The action's context.
   * Parameter p: The window passage.
   * Returns: The crouched walk.
   * If the window has no sill or aperture, or the head
   * cannot get under the sill.
   */
  export function window(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCover.IParams>,
    p: IAutoMovieMotionHumanCoverWindow,
  ): IAutoMovieMotionHumanPrepared {
    const body: IAutoMovieMotionHumanBody = context.body;
    const face: coverWall.IFace = coverWall.read(context, p.window, "aperture");
    const reader: IAutoMovieMotionHumanPropReader = context.prop(p.window);
    const sill: IAutoMovieAffordance | undefined =
      reader.prop.affordances?.find(
        (item: IAutoMovieAffordance): boolean => item.id === "sill",
      );
    if (sill === undefined)
      throw coverWall.refusal("window", p.window, "the window has no sill");
    const sillHeight: number = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: {
        type: "offset",
        of: { type: "root", entity: p.window },
        transform: {
          position: sill.frame.translation,
          rotation: sill.frame.rotation,
        },
      },
    })(0).position.y;
    const margin: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "cover.sillMargin" });
    const crouch: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "cover.crouch" });
    const deepest: number = crouch.value * body.measure.hipHeight;
    const drop: number = Math.max(
      0,
      body.measure.headHeight - (sillHeight - margin.value),
    );
    if (drop > deepest)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "window",
        value: p.window,
        feasible: {
          kind: "range",
          minimum: body.measure.headHeight - deepest + margin.value,
          maximum: null,
          unit: "m",
        },
        reason: "the sill is lower than the crouched head can pass under",
        fix: "pass a higher window or crawl under it",
      });

    // The lane runs along the room's side of the window wall, a step off it.
    const gap: number = body.measure.chestDepth + body.measure.footLength;
    const here: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(context.entry.posture.root, face.center),
      face.axis,
    );
    const pitch: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "cover.pitch" });
    const creep: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "cover.creep" });
    return travel(
      context,
      {
        target: world(lane(face, gap, p.along)),
        via: [world(lane(face, gap, here))],
        arrivalFacing: "path",
        pace: "slow",
        gait: {
          froude: creep.value,
          lean: pitch.value * (drop / deepest),
          bob: { mean: -drop / body.measure.hipHeight, amplitude: 0 },
        },
      },
      [margin.use, crouch.use, pitch.use, creep.use],
    );
  }

  /*
   * The heading, degrees, of a horizontal direction; 0 faces +Z.
   */
  function yawOf(direction: IAutoMovieVector3): number {
    return (Math.atan2(direction.x, direction.z) * 180) / Math.PI;
  }
}

/* Express a lane's stop in the floor's frame. */
function lane(
  face: coverWall.IFace,
  gap: number,
  along: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    face.center,
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(face.axis, along),
      AutoMovieEngineVector3.scale(face.normal, gap),
    ),
  );
}

/* Give Base a fixed world point on the floor. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieEngineQuaternion.identity() },
  };
}

/* Use the measured route's existing gait clock and plants. */
function travel(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IRoute,
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanPrepared {
  const { duration: seconds } = AutoMovieMotionHumanBase.route(context, route);
  const phases: IAutoMovieMotionHumanPhases<"move" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "move", length: seconds, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    yields: [],
    phases,
    base: AutoMovieMotionHumanBase.travel(context, {
      ...route,
      phases,
      start: "start",
      end: "end",
    }),
    parts: defaults.length === 0 ? [] : [prepareHumanPart({ defaults })],
  });
}
