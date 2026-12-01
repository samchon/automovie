import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";

export namespace HumanSurfaceBoardContact {
  /*
   * The board frame and rectangular deck envelope admitted for one staged
   * phrase.
   */
  export interface IDeck {
    /*
     * Sample the board's own world frame on this action's clock.
     */
    at(seconds: number): IAutoMovieRigidTransform;
    /*
     * Get a named contact in board-local metres.
     */
    site(id: string, kind: IAutoMovieAffordance["kind"]): IAutoMovieVector3;
    /*
     * Verify a site lies on the board's material top and inside its extent.
     */
    plant(point: IAutoMovieVector3, name: string): void;
    /*
     * The deck's centre in board-local metres.
     */
    centre: IAutoMovieVector3;
    /*
     * The deck's side-to-side extent in metres.
     */
    width: number;
    /*
     * The deck's nose-to-tail extent in metres.
     */
    length: number;
  }

  /*
   * What a deck is read from: the action's start and the board's reader.
   */
  export interface IDeckContext {
    /*
     * The action's start, film seconds.
     */
    start: number;

    /*
     * The board's affordances and its frame at a film second.
     */
    prop(subject: string): IDeckContextPropResult;
  }

  /*
   * Admit the board and use the prop's existing local affordances throughout.
   */
  export function deck(context: IDeckContext, on: string): IDeck {
    const prop: ReturnType<IDeckContext["prop"]> = context.prop(on);
    function contact(
      id: string,
      kind: IAutoMovieAffordance["kind"],
    ): IAutoMovieAffordance {
      const candidate: IAutoMovieAffordance | undefined =
        prop.prop.affordances?.find(
          (affordance: IAutoMovieAffordance): boolean =>
            affordance.id === id && affordance.kind === kind,
        );
      if (candidate === undefined)
        return refuseBoard(id, "the prop needs a " + kind + " affordance");
      return candidate;
    }
    const surface: IAutoMovieAffordance = contact("deck", "surface");
    const centre: IAutoMovieVector3 = surface.frame.translation;
    const width: number | undefined = surface.width;
    const length: number | undefined = surface.depth;
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      surface.frame.rotation,
      UP,
    );
    if (
      width === undefined ||
      length === undefined ||
      width <= 0 ||
      length <= 0 ||
      AutoMovieEngineVector3.distance(normal, UP) > 1e-6
    )
      return refuseBoard(
        on,
        "the scene prop needs a bounded horizontal deck in its own frame",
      );
    return {
      at: (seconds: number): IAutoMovieRigidTransform =>
        prop.frame(context.start + seconds),
      site: (
        id: string,
        kind: IAutoMovieAffordance["kind"],
      ): IAutoMovieVector3 => contact(id, kind).frame.translation,
      plant: (point: IAutoMovieVector3, name: string): void => {
        if (
          Math.abs(point.x - centre.x) > width / 2 ||
          Math.abs(point.z - centre.z) > length / 2 ||
          Math.abs(point.y - centre.y) > GAP
        )
          refuseBoard(name, "the contact lies outside the board's deck");
      },
      centre,
      width,
      length,
    };
  }

  /*
   * Format one named refusal from the indicated support affordance.
   */
  export function refuseBoard(value: string, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value,
      feasible: null,
      reason,
      fix: "stage a board with matching support geometry and phase timing",
    });
  }

  /*
   * How far a board contact (a plant on the deck, a wheel on the street) may
   * lie off its surface, metres: a contact site's placement bound
   * (`AutoMovieEngineFilmTolerance.SITE`).
   */
  export const GAP: number = AutoMovieEngineFilmTolerance.SITE;

  /*
   * Orient a point or pose against the board's world frame.
   */
  export function world(
    frame: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
    );
  }

  /*
   * Express a world point in the current board frame.
   */
  export function local(
    frame: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(point, frame.position),
    );
  }

  /*
   * A planted or unplanted sole goal whose target lies in world metres.
   */
  export function ankle(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    sole: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ): Omit<IAutoMovieHumanLimbGoal, "bend"> {
    const contact: IAutoMovieVector3 = humanFootOffset(body, side, "sole");
    return {
      point: AutoMovieEngineVector3.subtract(
        sole,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
      contact,
      planted,
    };
  }

  /*
   * A yaw in degrees measured from positive Z.
   */
  export function heading(rotation: IAutoMovieQuaternion): number {
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    return Math.atan2(forward.x, forward.z) / AutoMovieEngineQuaternion.DEG2RAD;
  }

  /*
   * The existing minimum-jerk ease between two phase shares.
   */
  export function ease(at: number, from: number, to: number): number {
    return AutoMovieEngineMotionSampling.minimumJerk(
      Math.max(0, Math.min(1, (at - from) / (to - from))),
    ).s;
  }

  /*
   * A declared support interval on the board or on the world floor.
   */
  export function plant(
    part: IAutoMovieMotionHumanContactWindow["part"],
    from: number,
    to: number,
    support: IAutoMovieMotionHumanContactWindow.ISupport,
    kind: IAutoMovieMotionHumanContactWindow["kind"] = "plant",
  ): IAutoMovieMotionHumanContactWindow {
    return { part, from, to, support, kind };
  }

  /** The result of `IDeckContext.prop`. */
  export interface IDeckContextPropResult {
    prop: Pick<IAutoMovieMotionHumanPropReader["prop"], "affordances">;
    frame(seconds: number): IAutoMovieRigidTransform;
  }
}

/*
 * Vertical in the deck frame.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
