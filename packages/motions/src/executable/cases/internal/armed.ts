import { AutoMovieArchetypeClub, AutoMovieArchetypeSword } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieModelDeclaration, IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

/** Weapons within a performer's reach and the performer `a` who has taken one up. */
export namespace armed {
  export const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

  /** An arming sword. */
  export const sword = (id: string): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeSword.create({ location: here(), kind: "armingSword", id }, 1);

  export const knife = (id: string): IAutoMovieModelDeclaration => AutoMovieArchetypeSword.create({
    location: here(), kind: "knife", bladeLength: 0.178, bladeWidth: 0.028, hiltLength: 0.12, balance: 0.02, mass: 0.28, id,
  }, 1);

  export const club = (id: string): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeClub.create({ location: here(), kind: "baton", id, mass: 0.55 }, 1);

  /** A weapon standing at one hand's reach. */
  export function prop(id: string, model: IAutoMovieModelDeclaration, side: AutoMovieHumanSide = "right"): IAutoMovieMotionPerformance.IProp {
    return AutoMovieMotionHumanObject.prop({
      id, location: here(), subject: model, fixed: false,
      frame: { position: { x: side === "left" ? 0.25 : -0.25, y: 0.95, z: 0.2 }, rotation: AutoMovieGeometryQuaternion.identity() },
    });
  }

  /** Stand, then take the weapon by a handle. */
  export function take(id: string, handle: string = "grip", hand: AutoMovieHumanSide = "right"): AutoMovieMotionHumanChainCore {
    return AutoMovieMotionHumanChain.subject("a")
      .play({ id: "stand", location: here(), ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) })
      .play({
        id: "take", location: here(),
        ...AutoMovieMotionHumanHandling.pickUp({ prop: id, handle, hand, lift: 0, reach: 0.35, gripClosed: 0 }),
      });
  }

  /** The hand grips the weapon at an instant. */
  export function held(id: string, instant: IMotionFeatureCase.Instant, side: AutoMovieHumanSide = "right"): IMotionFeaturePromise {
    return {
      type: "contact", part: side === "left" ? "leftHand" : "rightHand", kind: "grip", with: id, open: true,
      during: { type: "at", instants: [instant] },
    };
  }

  /** An event of one of the performer's actions, its `stroke` unless named. */
  export function at(action: string, event: string = "stroke"): IMotionFeatureCase.IEvent {
    return { type: "event", subject: "a", event, action };
  }
}
