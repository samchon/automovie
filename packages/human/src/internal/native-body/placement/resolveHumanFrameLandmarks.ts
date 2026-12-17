import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Frames } from "../f1-contracts/IAutoMovieHumanF1Frames";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { resolveHumanPlacementPoint } from "./resolveHumanPlacementPoint";

/**
 * Read frame landmarks in world millimetres from one immutable placement.
 * Each named point is transported by its owning segment once on first use.
 * Posing a segment or editing its local coordinates requires a new reader.
 */
export function resolveHumanFrameLandmarks(
  table: IHumanPlacingTable,
  frames: IAutoMovieHumanF1Placement.IFrames,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): IAutoMovieHumanF1Frames.ILandmarks {
  const cache: Partial<IAutoMovieHumanF1Frames.ILandmarks> = {};
  function read(
    name: keyof IAutoMovieHumanF1Frames.ILandmarks,
  ): AutoMovieVector3Tuple {
    return (cache[name] ??=
      resolveHumanPlacementPoint(table, name, frames, locals));
  }
  return {
    get epicondyleLateral(): AutoMovieVector3Tuple {
      return read("epicondyleLateral");
    },
    get epicondyleMedial(): AutoMovieVector3Tuple {
      return read("epicondyleMedial");
    },
    get styloidRadial(): AutoMovieVector3Tuple {
      return read("styloidRadial");
    },
    get styloidUlnar(): AutoMovieVector3Tuple {
      return read("styloidUlnar");
    },
    get femoralEpicondyleLateral(): AutoMovieVector3Tuple {
      return read("femoralEpicondyleLateral");
    },
    get femoralEpicondyleMedial(): AutoMovieVector3Tuple {
      return read("femoralEpicondyleMedial");
    },
    get pternion(): AutoMovieVector3Tuple {
      return read("pternion");
    },
    get suprasternale(): AutoMovieVector3Tuple {
      return read("suprasternale");
    },
    get pronasale(): AutoMovieVector3Tuple {
      return read("pronasale");
    },
    get nasion(): AutoMovieVector3Tuple {
      return read("nasion");
    },
    get subnasale(): AutoMovieVector3Tuple {
      return read("subnasale");
    },
    get stomion(): AutoMovieVector3Tuple {
      return read("stomion");
    },
    get cheilion(): AutoMovieVector3Tuple {
      return read("cheilion");
    },
    get globe(): AutoMovieVector3Tuple {
      return read("globe");
    },
    get endocanthion(): AutoMovieVector3Tuple {
      return read("endocanthion");
    },
    get exocanthion(): AutoMovieVector3Tuple {
      return read("exocanthion");
    },
    get metacarpalBase(): AutoMovieVector3Tuple {
      return read("metacarpalBase");
    },
    get tragion(): AutoMovieVector3Tuple {
      return read("tragion");
    },
  };
}
