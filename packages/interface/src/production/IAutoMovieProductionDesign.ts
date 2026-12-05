import type { IAutoMovieEnvironmentContext } from "../analysis/IAutoMovieEnvironmentContext";
import type { IAutoMovieDeliveryCrop } from "../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieRenderBudget } from "../render/IAutoMovieRenderBudget";
import type { IAutoMovieProductionLighting } from "../scene/IAutoMovieProductionLighting";
import type { IAutoMovieAcousticResponseProfile } from "./IAutoMovieAcousticResponseProfile";
import type { IAutoMovieCaptionReadabilityProfile } from "./IAutoMovieCaptionReadabilityProfile";
import type { IAutoMovieExternalMotionAdoption } from "./IAutoMovieExternalMotionAdoption";
import type { IAutoMovieProductionDeliverable } from "./IAutoMovieProductionDeliverable";
import type { IAutoMovieProductionFrameRate } from "./IAutoMovieProductionFrameRate";
import type { IAutoMovieProductionMixedVisualDeliveryPolicy } from "./IAutoMovieProductionMixedVisualDeliveryPolicy";
import type { IAutoMovieProductionTtsReceipt } from "./IAutoMovieProductionTtsReceipt";
import type { IAutoMovieProductionVisualDeliveryLane } from "./IAutoMovieProductionVisualDeliveryLane";
import type { IAutoMovieRepaintExecutionPolicy } from "./IAutoMovieRepaintExecutionPolicy";
import type { IAutoMovieRepaintGeneratorAdoption } from "./IAutoMovieRepaintGeneratorAdoption";
import type { IAutoMovieRepaintParameters } from "./IAutoMovieRepaintParameters";
import type { IAutoMovieRepaintReferenceInput } from "./IAutoMovieRepaintReferenceInput";
import type { IAutoMovieRepaintRequestEvidence } from "./IAutoMovieRepaintRequestEvidence";
import type { IAutoMovieSoundPropagationProfile } from "./IAutoMovieSoundPropagationProfile";
import type { IAutoMovieStoryClock } from "./IAutoMovieStoryClock";

/** Production-wide decisions supplied to film authoring and delivery. */
export interface IAutoMovieProductionDesign {
  /** Non-blank stable production id; film-level acceptance targets use it. */
  id: string;

  /** Non-blank human-facing title. */
  title: string;

  /**
   * Non-blank narrative promise supplied by the author; no sentence-count or
   * meaning parser.
   */
  logline: string;

  /**
   * Finite intended finished runtime in seconds, strictly above zero and on the
   * production frame clock.
   */
  targetRuntimeSeconds: number;

  /**
   * Intended delivery across the film.
   *
   * Deterministic delivery uses Engine and Render output directly. Repainted
   * delivery declares an appearance lane. Delivery admission does not read it.
   */
  visualDelivery: "deterministic" | "repainted" | "mixed";

  /** Ordered explicit occurrence lanes, required exactly for mixed delivery. */
  visualDeliveryLanes?: IAutoMovieProductionVisualDeliveryLane[];

  /** Versioned crossing policy, required exactly when explicit lanes cross. */
  mixedVisualDeliveryPolicy?: IAutoMovieProductionMixedVisualDeliveryPolicy;

  /**
   * Story clock every pinned shot and cross-shot criterion is measured on.
   *
   * Omitted means the author asserts no shared story time. Explicit engine
   * story validators own pin and cross-shot checks; the field does not invoke
   * them.
   */
  storyClock?: IAutoMovieStoryClock;

  /**
   * Light sources shared across shots on the story clock.
   *
   * Pass them explicitly to Engine lighting samplers. Use shot-local
   * `lightMotions` for changes owned by a shot.
   */
  lighting?: IAutoMovieProductionLighting;

  /**
   * Render cost limits by authored tier.
   *
   * Pass the budgets explicitly to Render preflight. An omitted limit is
   * unbudgeted.
   */
  renderBudgets?: IAutoMovieRenderBudget[];

  /**
   * User-selected external motion adoptions, unique by id and clip.
   *
   * Conversion and actor changes require a separate operation.
   */
  externalMotions?: IAutoMovieExternalMotionAdoption[];

  /**
   * Production-owned caption readability profiles, unique by language.
   *
   * Supply profiles explicitly to caption measurement. Omission supplies no
   * thresholds.
   */
  captionReadabilityProfiles?: IAutoMovieCaptionReadabilityProfile[];

  /**
   * Authored propagation, room-response, and dialogue choices.
   *
   * Pass propagation and room responses explicitly to Engine. Verify dialogue
   * rights and synthesis separately from the declared provider and receipt.
   */
  sound?: IAutoMovieProductionDesign.ISound;

  /**
   * Intended proxy and final tiers for review and delivery.
   *
   * Pass tier choices explicitly to Render.
   */
  renderTiers?: IAutoMovieProductionDesign.IRenderTiers;

  /**
   * Intended repaint generator, policy, and shot requests.
   *
   * Execution, candidate selection, and sequence observation require separate
   * operations and records.
   */
  repaint?: IAutoMovieProductionDesign.IRepaint;

  /**
   * Intended order of live moving-boundary soft domains.
   *
   * Pass the list explicitly to the Engine selector. It preserves budget slots,
   * skips domains absent from the shot, and refuses selected static domains or
   * unselected moving domains.
   */
  simulation?: IAutoMovieProductionDesign.ISimulation;

  /**
   * Site conditions for environmental analysis.
   *
   * Pass the context explicitly to Engine validation and analysis. Ground,
   * weather, and neighbouring occluders stay outside the building model.
   */
  environmentContext?: IAutoMovieEnvironmentContext;

  /** Deterministic frame clock and raster format. */
  frameFormat: IAutoMovieProductionDesign.IFrameFormat;

  /** Bounded visual grammar rather than screenplay prose. */
  artDirection: IAutoMovieProductionDesign.IArtDirection;

  /** At least one output, with every deliverable id unique. */
  deliverables: IAutoMovieProductionDeliverable[];
}

/** Named shapes of `IAutoMovieProductionDesign`. */
export namespace IAutoMovieProductionDesign {
  /** The `dialogueSynthesis` of `sound` of `IAutoMovieProductionDesign`. */
  export interface ISoundDialogueSynthesis {
    /** Non-blank generator identity the host runtime must implement. */
    provider: string;

    /** Non-blank exact model repository or local tool identity. */
    model: string;

    /** Non-blank immutable model revision. */
    modelRevision: string;

    /** Non-blank weight quantization the adopted revision was taken at. */
    dtype: string;

    /** Authored non-blank execution-device identity. */
    device: string;

    /** Non-blank voice identity inside that model revision. */
    voice: string;

    /** Finite speaking rate strictly above zero. */
    speed: number;

    /**
     * Authored cost and consumer reason with optional descriptive source,
     * license and terms metadata; no independent rights-review proof.
     */
    generatorProvenance: IAutoMovieProductionTtsReceipt["generatorProvenance"];
  }

  /** The `speakerBindings` of `sound` of `IAutoMovieProductionDesign`. */
  export interface ISoundSpeakerBinding {
    /** Non-blank speaker identity carried by the dialogue line. */
    speaker: string;

    /** Non-blank compiled actor node id that owns the mouth layer. */
    actor: string;
  }

  /** The `proxy` of `renderTiers` of `IAutoMovieProductionDesign`. */
  export interface IRenderTiersProxy {
    /** Stable tier identity used in slots, chunks, and publication paths. */
    kind: "proxy";

    /** Output raster multiplier in `(0, 1]`. */
    resolutionScale: number;

    /** Keep every Nth source frame; an integer from 1 through 16. */
    frameStep: number;
  }

  /** The `final` of `renderTiers` of `IAutoMovieProductionDesign`. */
  export interface IRenderTiersFinal {
    /** Stable tier identity used in slots, chunks, and publication paths. */
    kind: "final";

    /** Output raster multiplier; exactly one at the final tier. */
    resolutionScale: number;

    /** Source frame stride; exactly one at the final tier. */
    frameStep: number;
  }

  /** The `requests` of `repaint` of `IAutoMovieProductionDesign`. */
  export interface IRepaintRequest {
    /** Authored shot id this request repaints. */
    shot: string;

    /** Prompt, seed, preservation strength, and optional scalar controls. */
    parameters: IAutoMovieRepaintParameters;

    /** At least one manifest-registered role-specific reference. */
    references: IAutoMovieRepaintReferenceInput[];

    /** Stable addresses of the owners this request answers to. */
    evidence: IAutoMovieRepaintRequestEvidence;
  }

  /** The `simulation` of `IAutoMovieProductionDesign`. */
  export interface ISimulation {
    /** Unique, non-blank, trimmed domain ids in stable budget order. */
    liveWearableSoftBodies: string[];
  }

  /** The `frameFormat` of `IAutoMovieProductionDesign`. */
  export interface IFrameFormat {
    /**
     * Integer pixel width from 16 through 16,384. Width times height may not
     * exceed 16,777,216 pixels, the exact-frame review capture ceiling.
     */
    width: number;

    /**
     * Integer pixel height from 16 through 16,384. Width times height may not
     * exceed 16,777,216 pixels, the exact-frame review capture ceiling.
     */
    height: number;

    /** Finite frames per second, strictly above zero. */
    fps: number;

    /**
     * Exact frame rate when `fps` is fractional. Integer legacy rates use an
     * equivalent denominator of one when this field is omitted.
     */
    frameRate?: IAutoMovieProductionFrameRate;

    /** Output color space. */
    colorSpace: "srgb";

    /**
     * Optional normalized delivery-gate window projected onto the full output
     * raster. Omission and the complete `0,0,1,1` window are geometric no-ops.
     */
    crop?: IAutoMovieDeliveryCrop;
  }

  /** The `artDirection` of `IAutoMovieProductionDesign`. */
  export interface IArtDirection {
    /** Foundation visual style. */
    style: "primitive-3d";

    /**
     * Intended nonempty exact-string-unique palette entries; no surviving
     * whole-design gate checks text or CSS color syntax.
     */
    palette: string[];

    /** Non-blank rules that keep important silhouettes legible. */
    silhouettePriority: string;

    /** Non-blank rules for conveying scale with primitive geometry. */
    scaleGrammar: string;
  }

  /** The `sound` of `IAutoMovieProductionDesign`. */
  export interface ISound {
    /** Selected direct-path propagation model. */
    propagation?: IAutoMovieSoundPropagationProfile;

    /** Selected bounded derived or externally adopted room-response source. */
    acousticResponse?: IAutoMovieAcousticResponseProfile;

    /**
     * The exact dialogue generator this production adopted, if any.
     *
     * Provider, model, revision, inference choices and provenance are authored
     * declarations without credentials. Source, license and terms metadata are
     * optional descriptive claims through the receipt provenance type; they do
     * not establish a rights-review verdict.
     *
     * This repository has no synthesis writer or execution reader for this
     * design field. It does not currently narrow these choices to a provider
     * adapter or produce dialogue when present; omission adds no synthesis
     * declaration.
     */
    dialogueSynthesis?: IAutoMovieProductionDesign.ISoundDialogueSynthesis;

    /**
     * Joins from a screenplay speaker identity to the compiled actor whose
     * mouth performs that line.
     *
     * Speaker and actor identities state the intended explicit join rather than
     * inferring it from cast order or similar names. This design field
     * currently has no execution reader enforcing duplicate, missing-line or
     * absent-actor checks, so its presence is not a wired mouth-motion
     * binding.
     *
     * Omission states no intended join. Supplied receipt lip-sync joins and
     * numerical viseme derivation remain separate contracts; retaining this
     * declaration does not create a synthesis or actor-binding host.
     */
    speakerBindings?: Array<IAutoMovieProductionDesign.ISoundSpeakerBinding>;
  }

  /** The `renderTiers` of `IAutoMovieProductionDesign`. */
  export interface IRenderTiers {
    /**
     * Intended review tier with a reduction in at least one axis; explicit
     * Render tier normalization enforces that rule when given this shape, but
     * does not read this design field.
     */
    proxy: IAutoMovieProductionDesign.IRenderTiersProxy;

    /** Delivery tier; `resolutionScale` and `frameStep` are exactly one. */
    final: IAutoMovieProductionDesign.IRenderTiersFinal;
  }

  /** The `repaint` of `IAutoMovieProductionDesign`. */
  export interface IRepaint {
    /**
     * Authored runtime adoption and descriptive generator context;
     * source/license/terms metadata does not establish reviewed legal rights.
     */
    generator: IAutoMovieRepaintGeneratorAdoption;

    /** Bounded attempts, timeouts, cost, backoff, and retryable failures. */
    executionPolicy: IAutoMovieRepaintExecutionPolicy;

    /**
     * Intended authored requests by shot; the current repaint service does not
     * consume this list.
     */
    requests: Array<IAutoMovieProductionDesign.IRepaintRequest>;
  }
}
