import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareArticulatedBody } from "../../internal/templates/articulated-body/declareArticulatedBody";
import type { AutoMovieArchetypeChain } from "./AutoMovieArchetypeChain";

/** Articulated bodies with chains, mirrored limb pairs, skin surfaces and wearer rings. */
export namespace AutoMovieArchetypeArticulatedBody {
  /** Public maps and mass of the assembled body. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig"
  >;

  /** One chain rooted at a socket of the body. */
  export interface IChain {
    readonly at: IAutoMoviePartRef;
    readonly links: Readonly<Record<string, AutoMovieArchetypeChain.LinkSlot>>;
    /** Public control names of moving links, by link key. */
    readonly names?: Readonly<Record<string, string>>;
  }

  /** A left and right chain pair sharing one link definition, the right one mirrored across X. */
  export interface IPair {
    readonly left: IAutoMoviePartRef;
    readonly right: IAutoMoviePartRef;
    readonly links: Readonly<Record<string, AutoMovieArchetypeChain.LinkSlot>>;
    readonly names?: {
      readonly left?: Readonly<Record<string, string>>;
      readonly right?: Readonly<Record<string, string>>;
    };
  }

  /** Inputs of one articulated body. */
  export interface IInput {
    /** Local occurrence key of the torso body. */
    readonly base: string;
    /** Torso or spine carrier with sockets for chains and limbs. */
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    /** Optional spine chain rooted on the body. */
    readonly spine?: IChain;
    /** Named head, neck, tail or wing sub-chains. */
    readonly chains?: Readonly<Record<string, IChain>>;
    /** Named mirrored left and right limb pairs. */
    readonly limbs?: Readonly<Record<string, IPair>>;
    readonly cages?: IAutoMoviePartAssembly["cages"];
    readonly webs?: IAutoMoviePartAssembly["webs"];
    readonly covers?: IAutoMoviePartAssembly["covers"];
    readonly wearerSurface?: IAutoMoviePartAssembly["wearerSurface"];
    readonly wearerRings?: IAutoMoviePartAssembly["wearerRings"];
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Compose one articulated body from its root, chains, mirrored limb pairs and skin. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareArticulatedBody(input);
  }
}
