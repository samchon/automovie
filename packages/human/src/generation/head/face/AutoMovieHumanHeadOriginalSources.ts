import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadOriginalSources,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import { humanHeadOriginalSourcesCreate } from "../../../internal/head/head-original-sources/humanHeadOriginalSourcesCreate";
import { humanHeadOriginalSourcesNames } from "../../../internal/head/head-original-sources/humanHeadOriginalSourcesNames";
import { humanHeadOriginalSourcesTapeInvariant } from "../../../internal/head/head-original-sources/humanHeadOriginalSourcesTapeInvariant";

/**
 * Explicit selected/full regional source requests on one canonical numerical
 * host.
 *
 * Two hosts serve these requests. A request whose every original reads the mass
 * only on or below nasion is authored on the canonical family's pre-closure
 * member (`IBase.tapeInvariant`), which equals every closed member there bit
 * for bit (the proof is on that field), so it never pays the upper head-tape
 * closure. Those originals and their reads are: the nose (`frontAt` at the
 * nasion-tip midpoint), both lips (one native contact section at stomion), the
 * philtrum (subnasale to labrale superius) and the mentolabial sulcus (at
 * sublabiale) on the mass, the lobule, alae and nostrils on the nose, and the
 * eye studies, which read the layout's landmarks only. Every other request
 * keeps the closed host: the orbital domes read the mass across the palpebral
 * fissure's height around the eye level, which reaches nasion, and the auricles
 * attach up to superaurale, above it. Requests mixing both kinds, an absent
 * list and the nested ear names retain the existing complete regional catalogue
 * on the closed host. This is a dependency boundary inside the existing native
 * bank; it is not the planned composed S01 source.
 */
export namespace AutoMovieHumanHeadOriginalSources {
  /**
   * Existing public regional-name protocol, before any host or source is
   * acquired. Nested/ear names are admitted requests for the existing whole
   * catalogue; listing them is neither a constructor nor a new S01
   * composition.
   */
  export function names(): string[] {
    return humanHeadOriginalSourcesNames();
  }

  /**
   * Originals whose every mass read lies on or below nasion, so the pre-closure
   * host serves them exactly (see the namespace comment for each read).
   */
  export function tapeInvariant(name: string): boolean {
    return humanHeadOriginalSourcesTapeInvariant(name);
  }

  /**
   * Retain actual original objects and failures in this one immutable source
   * invocation.
   */
  export function create(
    base: IAutoMovieHumanHeadComposer.IBase,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    places?: IAutoMovieHumanHeadComposer.IPlaces,
  ): IAutoMovieHumanHeadOriginalSources.IOutput {
    return humanHeadOriginalSourcesCreate(base, ears, places);
  }
}
