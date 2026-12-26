import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { GROUND_TOP } from "./GROUND_TOP";

/** A person who lies on the back from the first second on. */
export namespace liesOnBack {
  /**
   * The person with the hips over a place.
   *
   * @param props.facing Degrees to the left by which the way from the head to the feet is turned out of +Z.
   */
  export function placed({ facing = 0, at, ...props }: Pick<Parameters<typeof placePerson>[0], "id" | "person" | "values"> & { readonly at: IAutoMovieVector3; readonly facing?: number }): IPlacedModel {
    const { body, ...model } = placePerson({ ...props, at });
    const rotation = AutoMovieGeometryQuaternion.multiply(rotatedBy("y", facing), rotatedBy("x", -90));
    return { ...model, body: { ...body, start: { in: { type: "world" }, place: { position: { ...at, y: at.y + DEEP }, rotation }, values: props.values ?? [] } } };
  }

  /** What lies bears the body to the end of the staging: the act `<person> lies`. */
  export function stays(person: string, on: IAutoMovieFrameReference = GROUND_TOP): IAutoMovieStagingGroup {
    const bears = (end: string) => ({ a: on, b: onPart(person, end), hold: { ...keptFrom(STAGE_START), turnX: OPEN, turnZ: OPEN } });
    return AutoMovieMotionContact.bear({
      id: `${person} lies`, location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED,
      ends: [bears("seat"), bears("upperBack"), bears("headBack"), bears("leftHeel"), bears("rightHeel")],
    });
  }

  /** Metres from the joint of the hips down to what the back lies on. It is chosen. */
  const DEEP: number = 0.11;
}
