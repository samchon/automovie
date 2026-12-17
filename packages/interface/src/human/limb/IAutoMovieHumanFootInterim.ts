import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanSiteControls } from "../anatomy/IAutoMovieHumanSiteControls";
import type { IAutoMovieHumanBodyMeasures } from "../anthropometry/IAutoMovieHumanBodyMeasures";
import type { IAutoMovieHumanFootInterimAnkleSource } from "../construction/IAutoMovieHumanFootInterimAnkleSource";
import type { IAutoMovieHumanFootToeSources } from "../construction/IAutoMovieHumanFootToeSources";
import type { IAutoMovieHumanSourceDefinition } from "../construction/IAutoMovieHumanSourceDefinition";
import type { IAutoMovieHumanFootFrame } from "./IAutoMovieHumanFootFrame";
import type { IAutoMovieHumanFootPart } from "./IAutoMovieHumanFootPart";
import type { IAutoMovieHumanLegWalk } from "./IAutoMovieHumanLegWalk";

/**
 * Type contracts exchanged by AutoMovieHumanFootInterim; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanFootInterim {
  /** The ankle a foot hangs from: a leg definition or a standalone source. */
  export type IAnkleInput =
    | IAutoMovieHumanLegWalk.IDefinition
    | IAutoMovieHumanFootInterimAnkleSource;

  /**
   * The foot input and all five toe sources sharing its actual floor frame and
   * metatarsal support origin, before loft or skin construction.
   */
  export interface IDefinition {
    /**
     * The actual foot builder input, including its shared regional support
     * datum.
     */
    foot: IAutoMovieHumanFootPart.IInput;

    /**
     * Same final original read by the attachments, metric owner and production
     * loft.
     */
    definition: IAutoMovieHumanSourceDefinition;

    /** Hallux first, each with its actual generated attachment and walk. */
    toes: IAutoMovieHumanFootToeSources.ICandidate[];

    /**
     * Nonfatal attachment-premise diagnostics retained before any join or skin.
     * An unavailable breadth source throws before a normalized record can be
     * returned.
     */
    diagnostics: IAutoMovieLoftContract.IDiagnostic[];
  }

  /**
   * Shared local source controls and child inputs; actual parent publication
   * stays an explicit method.
   */
  export interface IPrepared extends Omit<IDefinition, "definition"> {
    /**
     * Same original scalar/frame controls consumed by the foot and its toe
     * contacts.
     */
    controls: IAutoMovieHumanSiteControls.IOutput;

    /**
     * Publish the same prepared controls on explicit original or assembly demand.
     */
    definition(): IAutoMovieHumanSourceDefinition;
  }

  /**
   * The args argument of AutoMovieHumanFootInterim.define. Explicit
   * original-parent publication preserves the previous public definition
   * contract.
   */
  export type DefineArgs = [
    name: "left" | "right",
    d: IAutoMovieHumanFootFrame.IDimensions,
    ankle: AutoMovieVector3Tuple,
    leg: IAnkleInput,
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ];
}
