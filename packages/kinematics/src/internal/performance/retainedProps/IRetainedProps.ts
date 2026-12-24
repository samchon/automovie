import type {
  IAutoMovieGarmentCut,
  IAutoMovieModelProducts,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSheath,
  IAutoMovieMotionMoved,
  IAutoMovieRigidTransform,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";

import type { ApplyGoals } from "../../human-action/ApplyGoals";
import type { IDrives } from "../../human-drive/IDrives";
import type { IBearingCourse } from "../../human-support/IBearingCourse";
import type { IReplayInput } from "../../playback/IReplayInput";
import type { IFlightBody } from "../../projectile-flight/IFlightBody";
import type { IPreparedFlights } from "../../projectile-flight/IPreparedFlights";
import type { IPerformanceSnapshot } from "../IPerformanceSnapshot";

export interface IRetainedProps {
  readonly actorAffordances?: ReadonlyMap<string, IAutoMovieModelProducts["affordances"]>;
  readonly bearingCourses?: Map<Reader.IAction, IBearingCourse>;
  readonly fits?: ReadonlyMap<string, ApplyGoals>;
  /** Original material and posed boundaries for movements that alter constraints. */
  readonly materials?: ReadonlyMap<string, {
    readonly input: IReplayInput;
    /** The solved garments under it. */
    readonly below: readonly Garment.ILayer[];
    /** What a garment of a dressing is sewn from. */
    readonly cut?: IAutoMovieGarmentCut;
  }>;
  readonly participants?: ReadonlyMap<string, IAutoMovieMotionHumanProp>;
  readonly apertures?: ReadonlyMap<string, { width: number; height: number }>;
  readonly movements?: (id: string) => readonly {
    readonly action?: string;
    readonly body: IAutoMovieMotionMoved.IBody;
    readonly stop: number;
  }[] | undefined;
  readonly sheaths?: ReadonlyMap<string, IAutoMovieMotionHumanSheath.IStaging>;
  readonly drives?: IDrives;
  readonly bodies?: ReadonlyMap<string, IFlightBody>;
  readonly spheres?: ReadonlyMap<string, NonNullable<IFlightBody["sphere"]>>;
  readonly releases?: IPreparedFlights["releases"];
  readonly terminal?: number;
  readonly placed?: (
    id: string,
    instant: Reader.IInstant,
  ) => IAutoMovieRigidTransform | null;
  readonly carrier?: (
    subject: string, site: string | undefined, instant: Reader.IInstant, selected?: Reader.ISubject,
  ) => IAutoMovieRigidTransform | undefined;
  readonly fracture?: (
    request: Reader.IFracture,
    hit: Reader.IInteraction,
    instant: Reader.IInstant,
  ) => ReturnType<Reader["fracture"]>;
  readonly declarations: IPerformanceSnapshot["props"];
  readonly sites: ReadonlyMap<string, ReadonlyMap<string, IAutoMovieRigidTransform>>;
  /** Seat, footrest and handhold site names on stationary un-attached non-fixed seat carrier props. */
  readonly seatStations?: ReadonlyMap<string, ReadonlySet<string>>;
}
