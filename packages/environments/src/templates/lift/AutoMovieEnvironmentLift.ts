import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierFitting,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import { declareLift } from "../../internal/templates/declareLift";

export namespace AutoMovieEnvironmentLift {
  export interface IEntrance {
    readonly site: string;
    readonly joints?: readonly string[];
    readonly doors?: IAutoMovieEnvironmentOpeningFillModel;
  }

  export interface IBuild {
    readonly wall: number;
    readonly slab: number;
    readonly shaft: IAutoMovieEnvironmentFinish;
    readonly landing: IAutoMovieEnvironmentFinish;
    readonly pit?: number;
    readonly overhead?: number;
  }

  export type Stop = number | {
    readonly entrance: string;
    readonly height: number;
  } | {
    readonly entrance: string;
    readonly anchor: readonly [string, ...string[]];
  };

  export interface IProps {
    readonly car: AutoMovieEnvironmentTrack.ICar["model"];
    readonly entrances: Readonly<Record<string, IEntrance>>;
    readonly stops: Readonly<Record<string, Stop>>;
    readonly rest: { readonly stop: string; readonly doors: "open" | "closed" };
    readonly gap: number;
    readonly landingDepth: number;
    readonly build: IBuild;
    /**
     * Positive distance in metres with full gain over the nearer half, or
     * door gain by signed distance from each stop in metres.
     */
    readonly unlocking: number | IAutoMovieRigCouplingSum.ITable;
    /** Running site of the car. Defaults to its first entrance. */
    readonly runs?: string;
    readonly call?: Omit<IAutoMovieEnvironmentCarrierFitting, "id">;
  }

  /** Join each landing to the supplied car on a vertical way, pairing door joints in order. */
  export function lift(props: IProps): IAutoMovieEnvironmentCarrier {
    return declareLift(props);
  }
}
