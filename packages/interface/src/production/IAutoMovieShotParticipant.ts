/** An explicitly required performing actor or compact formation in a shot. */
export type IAutoMovieShotParticipant =
  | IAutoMovieShotParticipant.IActor
  | IAutoMovieShotParticipant.IFormation;

/** Named shapes of `IAutoMovieShotParticipant`. */
export namespace IAutoMovieShotParticipant {
  /** The `kind: "actor"` variant of `IAutoMovieShotParticipant`. */
  export interface IActor {
    /** Named actor participant. */
    kind: "actor";

    /** Actor id. */
    id: string;
  }

  /** The `kind: "formation"` variant of `IAutoMovieShotParticipant`. */
  export interface IFormation {
    /** Formation participant. */
    kind: "formation";

    /** Formation id. */
    id: string;
  }
}
