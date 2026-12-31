import type { BoatDimension } from "./BoatDimension";

export interface IBoatModels {
  readonly rowboat: Readonly<Record<string, Readonly<Partial<Record<BoatDimension, number>>>>>;
  readonly canoe: Readonly<Record<string, Readonly<IBoatModels.ICanoe>>>;
}

export namespace IBoatModels {
  export interface ICanoe extends Readonly<Record<"length" | "beam" | "depth" | "endHeight", number>> {
    readonly layups: Readonly<Record<string, number>>;
  }
}
