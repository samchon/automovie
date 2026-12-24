import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import { deliveryFailure } from "./deliveryFailure";
import { measureDelivery } from "./measureDelivery";

export class DeliveryPlan implements IAutoMovieFilmDeliveryPlan {
  public readonly type = "plan";
  public readonly expected: IAutoMovieFilmDeliveryPlan.IContent;
  public readonly influences: IAutoMovieFilmDeliveryPlan["influences"];
  public readonly outcomes: readonly IAutoMovieExportOutcome[];
  public readonly segments: readonly IAutoMovieFilmDeliveryPlan.ISegment[];
  public readonly reservations: readonly IAutoMovieFilmDeliveryPlan.IReservation[];
  private captures: readonly IDeliveryCapture[] | null;
  private readonly fingerprint: string;
  private readonly probes: Map<IAutoMovieFilmDeliveryPlan.IProbe, readonly [number, number]> = new Map();

  public constructor(
    private readonly owner: object,
    captures: readonly IDeliveryCapture[],
    resources: readonly IAutoMovieFilmDeliveryPlan.IResource[],
    private readonly prior: readonly IAutoMovieExportOutcome[],
    private readonly policy: Pick<IAutoMovieExportOptions, "allow" | "budgets">,
    digest: (content: IAutoMovieFilmDeliveryPlan.IContent) => string,
    projected: readonly IAutoMovieExportOutcome[] = [],
    influences: IAutoMovieFilmDeliveryPlan["influences"] = [],
    /** Findings that came with the plan. The assessment tells only new ones. */
    private readonly told: readonly IAutoMovieCompilerLocated<IAutoMovieExportError>[] = [],
  ) {
    this.outcomes = structuredClone(projected);
    this.influences = structuredClone(influences);
    this.prior = structuredClone(prior);
    this.policy = structuredClone(policy);
    this.captures = captures;
    this.expected =
      structuredClone({ resources, channels: captures.flatMap((
      capture: IDeliveryCapture,
    ) => capture.channels) });
    this.fingerprint = digest(this.expected);
    this.segments =
      structuredClone(captures.map((capture: IDeliveryCapture) => capture.segment));
    for (const [i, segment] of this.segments.entries())
      for (const [index, probe] of segment.probes.entries())
        this.probes.set(probe, [i, index]);
    this.reservations = this.segments.map((segment: IAutoMovieFilmDeliveryPlan.ISegment, i: number):
      IAutoMovieFilmDeliveryPlan.IReservation => ({
      entryId: segment.entryId, bytes: captures[i]!.bytes,
      capture: (
        probe: IAutoMovieFilmDeliveryPlan.IProbe,
      ): ReturnType<IAutoMovieFilmDeliveryPlan.IReservation["capture"]> => {
        const capture: IDeliveryCapture | undefined = this.captures?.[i];
        const address: readonly [number, number] | undefined = this.probes.get(probe);
        const index: number = address?.[0] === i ? address[1] : -1;
        const reference: IAutoMovieFilmDeliveryPlan.IProbe | undefined = capture?.segment.probes[index];
        if (!capture || !reference || probe.second !== reference.second || probe.side !== reference.side ||
          probe.channels.length !== reference.channels.length || probe.channels.some((
            path: readonly string[],
            j: number,
          ): boolean =>
            path.length !== reference.channels[j]!.length || path.some((
              part: string,
              k: number,
            ): boolean => part !== reference.channels[j]![k])))
          return refuse("film.delivery", "delivery", ["probe"], segment.entryId, "An active retained probe",
            "The probe is foreign, modified or released.", "Use the original probe before releasing its reservation.");
        return { success: true, value: capture.rows[index]!.map((
          row: Float64Array,
        ): Float64Array => row.slice()) };
      },
    }));
  }

  public assess(owner: object, decoded: IAutoMovieFilmDeliveryPlan.IContent,
    digest: (content: IAutoMovieFilmDeliveryPlan.IContent) => string): ReturnType<IAutoMovieCompilerFilm["assessDelivery"]> {
    if (!this.captures || owner !== this.owner)
      return deliveryFailure("The plan belongs to a different source or is released.", ["plan"], "revision");
    const captures: readonly IDeliveryCapture[] = this.captures;
    this.release();
    if (digest(this.expected) !== this.fingerprint || this.expected === decoded)
      return deliveryFailure("The source reference changed or was passed back as decoded evidence.", ["decoded"], "identity");
    const { warnings, ...measured } = measureDelivery(
      this.expected,
      decoded,
      captures,
      this.policy,
      this.prior,
    );
    const known: Set<string> = new Set(
      this.told.map((item): string => JSON.stringify(item)),
    );
    const fresh = (warnings ?? []).filter(
      (item): boolean => !known.has(JSON.stringify(item)),
    );
    return fresh.length ? { ...measured, warnings: fresh } : measured;
  }

  public release(): void {
    this.captures = null;
    this.probes.clear();
  }
}
