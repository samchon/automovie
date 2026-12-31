import type { IAutoMovieModelDeclaration } from "@automovie/interface";

export type BoatKind = "rowboat" | "canoe" | "launch";
export type BoatOarPart = "Oarlock" | "Oar" | "Feather" | "Grip" | "Tip";
export type BoatAffordance =
  | `thwart${number}`
  | "sternSeat"
  | "inside"
  | "gunwale"
  | "bow"
  | "stern"
  | `${"left" | "right"}${BoatOarPart}`
  | `${"left" | "right"}${BoatOarPart}${number}`;

export type BoatDimension =
  | "length"
  | "beam"
  | "depth"
  | "draft"
  | "endHeight"
  | "seatHeight"
  | "bladeLength"
  | "bladeWidth"
  | "mass"
  | "parallel"
  | "bottomBoard"
  | "plank"
  | "post"
  | "rail"
  | "floorWidth"
  | "floorLength"
  | "floorBoard"
  | "thwartDepth"
  | "seatBoard"
  | "ledge"
  | "transomWidth"
  | "transomBoard"
  | "lock"
  | "lockStep"
  | "lockAft"
  | "oarInboard"
  | "oarLength"
  | "loom"
  | "lockBar"
  | "lockShank"
  | "gripDiameter"
  | "gripLength"
  | "bladeThickness"
  | "bladeClear"
  | "oarSweep"
  | "lockOverSeat"
  | "forwardThwart"
  | "sternThwart"
  | "bowSeatAhead"
  | "sternSeatAstern"
  | "thwartRoom"
  | "thwartBelow"
  | "thwarts";

export type BoatPartDimension = Exclude<BoatDimension, "thwarts">;
export type BoatColored = "hull" | "wood" | "oar" | "blade" | "oarlock";

export interface IBoatForm {
  readonly stern: "transom" | "sharp";
  readonly rowing: "sculls" | "sweeps" | "paddles";
}

export interface IBoatSeat {
  readonly name: string;
  readonly edge: IAutoMovieModelDeclaration.IExpression<string>;
  readonly faces: "bow" | "stern";
  readonly works?: string;
}

export interface IBoatSizes {
  readonly bottom: number;
  readonly floor: Readonly<{ readonly beam: number; readonly length: number; readonly thickness: number }>;
  readonly post: number;
  readonly plank: number;
  readonly transom: number;
  readonly seat: number;
  readonly ledge: number;
}

export interface IBoatRowboat {
  readonly forward: number;
  readonly stern: number;
}

export interface IBoatCanoe {
  readonly bow: number;
  readonly stern: number;
}

export interface IBoatLaunch {
  readonly thwarts: number;
  readonly room: number;
  readonly below: number;
}

export interface IBoatModels {
  readonly rowboat: Readonly<Record<string, Readonly<Partial<Record<BoatDimension, number>>>>>;
  readonly canoe: Readonly<Record<string, Readonly<IBoatModels.ICanoe>>>;
}
export namespace IBoatModels {
  export interface ICanoe extends Readonly<Record<"length" | "beam" | "depth" | "endHeight", number>> {
    readonly layups: Readonly<Record<string, number>>;
  }
}

export type BoatRowboatModel = "thamesSkiff" | "whitehallSkiff" | "whitehall17";
export type BoatCanoeModel = "prospector16" | "discovery169" | "spiritII" | "minnesotaII";
export type BoatModel = BoatRowboatModel | BoatCanoeModel;
export type BoatLayup =
  | "fiberglass"
  | "tuffStuff"
  | "tuffStuffExpedition"
  | "aramidLite"
  | "blueSteel"
  | "polyethylene"
  | "flexCore"
  | "aramidUltraLight"
  | "superLite"
  | "intekPolyester"
  | "intek"
  | "intekCarbon";
