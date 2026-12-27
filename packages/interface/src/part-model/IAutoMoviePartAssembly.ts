import type { IAutoMovieModelOutput } from "../model/IAutoMovieModelOutput";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelRig } from "../model/declaration/IAutoMovieModelRig";
import type { IAutoMoviePartAxis } from "./IAutoMoviePartAxis";
import type { IAutoMoviePartBand } from "./IAutoMoviePartBand";
import type { IAutoMoviePartFixed } from "./IAutoMoviePartFixed";
import type { IAutoMoviePartGuide } from "./IAutoMoviePartGuide";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";
import type { IAutoMoviePartSeam } from "./IAutoMoviePartSeam";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";

/**
 * Reusable assembly joining named child part occurrences and exposing explicit public maps.
 */
export interface IAutoMoviePartAssembly {
  readonly type: "assembly";

  /** Local occurrence key in `uses` anchoring this assembly's root link. */
  readonly base: string;

  /** Named child occurrences, keyed by literal local occurrence name. */
  readonly uses: Readonly<Record<string, IAutoMoviePartUse>>;

  /** Rigid and articulated structural joins between child occurrence ports. */
  readonly joins: Readonly<Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis>>;

  /** Public ports forwarded from child occurrences. Absent exposes no ports. */
  readonly ports?: Readonly<Record<string, IAutoMoviePartRef>>;

  /**
   * Public controls published by this assembly: a forwarded child control reference,
   * a local joint key, or a local channel name. Absent exposes no controls.
   */
  readonly controls?: Readonly<Record<string, IAutoMoviePartAssembly.Control>>;

  /** Public usable sites forwarded from child occurrences. Absent exposes no sites. */
  readonly sites?: Readonly<Record<string, IAutoMoviePartRef>>;

  /** Public visual boundaries forwarded from child occurrences. Absent exposes no boundaries. */
  readonly boundaries?: Readonly<Record<string, IAutoMoviePartRef>>;

  /** Visual surface-join requests between child occurrence boundaries. Absent keeps surfaces separate. */
  readonly seams?: readonly IAutoMoviePartSeam[];

  /**
   * Surfaces that can roll, by public name: a forwarded band of a direct child, which keeps
   * its source, axis and material, or one stated here. Absent, nothing here can roll.
   */
  readonly bands?: Readonly<
    Record<
      string,
      IAutoMoviePartRef | IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>
    >
  >;

  /**
   * Mass of the whole assembly in kilograms. What its measured and dense parts leave of it
   * goes to the `allocated` ones by their shares. Absent, the parts alone give the mass, and
   * an `allocated` part has nothing to take from. It may name a drawn quantity in kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly totalKg?: IAutoMovieModelDeclaration.IExpression<string>;

  /** Pairs of ports that the joints must keep together. Absent, none is checked. */
  readonly guides?: readonly IAutoMoviePartGuide[];

  /**
   * Channels, couplings and further rig statements. They name local joints, channels and
   * public controls and sites of this assembly, never what a child keeps to itself.
   *
   * A coupling gives the law of a joint whose `drive` is `"follower"`. A brake is a coupling
   * that holds a joint while a channel lies in a range, and the joint keeps its coordinate.
   */
  readonly rig?: IAutoMovieModelRig;

  /** What local channels move in the picture. Absent, a channel moves only its own morphs. */
  readonly outputs?: readonly IAutoMovieModelOutput.IDeclared[];
}

export namespace IAutoMoviePartAssembly {
  /** Local joint exported as a public control. */
  export interface IJointControl {
    readonly joint: string;
  }

  /** Local channel exported as a public control. */
  export interface IChannelControl {
    readonly channel: string;
  }

  /** Target of one public assembly control entry. */
  export type Control = IAutoMoviePartRef | IJointControl | IChannelControl;
}
