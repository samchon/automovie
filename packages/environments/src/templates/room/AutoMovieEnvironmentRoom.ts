import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPieceRow,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { declareFurnishedRoom } from "../../internal/templates/declareFurnishedRoom";
import { declarePlannedRoom } from "../../internal/templates/declarePlannedRoom";
import { declareRoomSpace } from "../../internal/templates/declareRoomSpace";

export namespace AutoMovieEnvironmentRoom {
  type Row<R> = R extends unknown ? Omit<R, "pieces"> & {
    readonly pieces: readonly AutoMovieEnvironmentFixture.IProps[];
  } : never;

  export interface IProps extends Omit<IAutoMovieEnvironmentFurnishing, "type" | "pieces" | "rows"> {
    readonly pieces?: readonly AutoMovieEnvironmentFixture.IProps[];
    readonly rows?: readonly Row<IAutoMovieEnvironmentPieceRow>[];
  }

  /** Furnish a room with independent pieces and repeated groups of supplied parts. */
  export function furnishedRoom(props: IProps): IAutoMovieEnvironmentFurnishing {
    return declareFurnishedRoom(props);
  }

  /** The slot name becomes the fixture id in the room. */
  export type Slot = Omit<AutoMovieEnvironmentFixture.IProps, "model" | "id"> & (
    | { readonly optional?: false; readonly model: AutoMovieEnvironmentFixture.Source }
    | { readonly optional: true; readonly model?: AutoMovieEnvironmentFixture.Source }
  );

  export interface IPlan {
    readonly room: IProps["room"];
    readonly slots: Readonly<Record<string, Slot>>;
    /** Place a supplied piece independently before resolving dependencies on empty slots. */
    readonly overrides?: IProps["overrides"];
  }

  /** Name empty optional slots so the compiler can omit their dependents after overrides. */
  export function plannedRoom(props: IPlan): IAutoMovieEnvironmentFurnishing {
    return declarePlannedRoom(props);
  }

  export interface ISpace extends AutoMovieEnvironmentFixture.IPlacementSet {
    readonly id: string;
    readonly layout?: IAutoMoviePartSpace.Layout;
    readonly openings?: NonNullable<IAutoMoviePartSpace["openings"]>;
    readonly children?: readonly IAutoMoviePartSpace.IChild[];
  }

  /** Install supplied parts and openings within the room's local layout. */
  export function roomSpace(props: ISpace): IAutoMoviePartSpace {
    return declareRoomSpace(props);
  }
}
