import type { IAutoMovieModelYieldSheet, IAutoMoviePartLeaf } from "@automovie/interface";

import type { E } from "./E";
import type { IShipBuild } from "./IShipBuild";
import type { IShipForm } from "./IShipForm";
import type { IShipMast } from "./IShipMast";
import type { ScenicShipColored } from "./ScenicShipColored";
import type { ScenicShipDimension } from "./ScenicShipDimension";
import type { ScenicShipKind } from "./ScenicShipKind";

export interface IScenicShipPartInput
  extends Readonly<Partial<Record<Exclude<ScenicShipDimension, "keelWidth">, E>>> {
  readonly kind?: ScenicShipKind | "own";
  readonly name?: string;
  readonly form?: IShipForm;
  readonly benches?: number;
  readonly masts?: readonly IShipMast[];
  readonly sheet?: Readonly<Omit<IAutoMovieModelYieldSheet, "held" | "carries" | "along" | "type">>;
  readonly build?: Readonly<Partial<IShipBuild>>;
  readonly colors?: Readonly<Partial<Record<ScenicShipColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
