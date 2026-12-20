import type { IDrives } from "../human-drive/IDrives";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IFlightBody } from "../projectile-flight/IFlightBody";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

export const retainedProps: unique symbol = Symbol("retainedProps");

export interface IRetainedProps {
  readonly drives?: IDrives;
  readonly bodies?: ReadonlyMap<string, IFlightBody>;
  readonly spheres?: ReadonlyMap<string, NonNullable<IFlightBody["sphere"]>>;
  readonly releases?: IPreparedFlights["releases"];
  readonly terminal?: number;
  readonly placed?: (id: string, instant: Reader.IInstant) => IAutoMovieRigidTransform | null;
  readonly carrier?: (
    subject: string, site: string | undefined, instant: Reader.IInstant, selected?: Reader.ISubject,
  ) => IAutoMovieRigidTransform | undefined;
  readonly declarations: IPerformanceSnapshot["props"];
  readonly sites: ReadonlyMap<string, ReadonlyMap<string, IAutoMovieRigidTransform>>;
}

export function retainedPropsOf(reader: Reader): IRetainedProps | undefined {
  const owner: Reader & { readonly [retainedProps]?: IRetainedProps } = reader;
  return owner[retainedProps];
}
