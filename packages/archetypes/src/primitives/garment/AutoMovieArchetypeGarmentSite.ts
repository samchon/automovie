import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { declareHold } from "../../internal/primitives/garment-site/declareHold";
import { declareLedge } from "../../internal/primitives/garment-site/declareLedge";
import { declarePassage } from "../../internal/primitives/garment-site/declarePassage";
import { declareSocket } from "../../internal/primitives/garment-site/declareSocket";
import { declareSurface } from "../../internal/primitives/garment-site/declareSurface";

/** Garment contact sites, opening passages and supports on the flat cut. */
export namespace AutoMovieArchetypeGarmentSite {
  /** A site where a hand takes an edge or reaches into a mouth. */
  export type Ledge = IAutoMovieGarmentSite.ILedge;

  /** A face that a palm lies on or another object rests against. */
  export type Surface = IAutoMovieGarmentSite.ISurface;

  /** A mouth that a hand or an object goes into. */
  export type Socket = IAutoMovieGarmentSite.ISocket;

  /** A stretch of a stitch run. */
  export type Run = IAutoMovieGarmentSite.IRun;

  /** A line drawn on a piece. */
  export type Line = IAutoMovieGarmentSite.ILine;

  /** One point of a piece with a direction for its cloth side. */
  export type Mark = IAutoMovieGarmentSite.IMark;

  /** A whole opening, such as the end of a sleeve. */
  export type Opening = IAutoMovieGarmentSite.IOpening;

  /** One further stop of a site reached when its closure is shut. */
  export type Stop = IAutoMovieGarmentSite.IStop;

  /** Minimum circumference and optional shape checks of an opening. */
  export type Passage = IAutoMovieGarmentDeclaration.IPassage;

  /** A rectangular passage shape in metres. */
  export type PassageShape = IAutoMovieGarmentDeclaration.IPassageShape;

  /** A passage check in one closure state and layer stack. */
  export type PassageFit = IAutoMovieGarmentDeclaration.IPassageFit;

  /** Measured extension of a finished edge. */
  export type Stretch = IAutoMovieGarmentDeclaration.IStretch;

  /** An opening held at its level on a support. */
  export type Hold = IAutoMovieGarmentDeclaration.IHold;

  /** An edge that fingers take, with its cloth side and optional closure-driven stops. */
  export function ledge(input: Omit<IAutoMovieGarmentSite.ILedge, "type">): IAutoMovieGarmentSite.ILedge {
    return declareLedge(input);
  }

  /** A polygon face that a palm lies on or another object rests against. */
  export function surface(input: Omit<IAutoMovieGarmentSite.ISurface, "type">): IAutoMovieGarmentSite.ISurface {
    return declareSurface(input);
  }

  /** A mouth that a hand or an object goes into, with how far it can go in. */
  export function socket(input: Omit<IAutoMovieGarmentSite.ISocket, "type">): IAutoMovieGarmentSite.ISocket {
    return declareSocket(input);
  }

  /** An opening that a body part must pass, with the minimum circumference it admits. */
  export function passage(input: IAutoMovieGarmentDeclaration.IPassage): IAutoMovieGarmentDeclaration.IPassage {
    return declarePassage(input);
  }

  /** An opening that a support holds, at a height or along a named wearer ring. */
  export function hold(input: IAutoMovieGarmentDeclaration.IHold): IAutoMovieGarmentDeclaration.IHold {
    return declareHold(input);
  }
}
