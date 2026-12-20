import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

export const retainedProps: unique symbol = Symbol("retainedProps");

export interface IRetainedProps {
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
