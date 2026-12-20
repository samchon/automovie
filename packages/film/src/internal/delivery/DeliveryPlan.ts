import type {
  IAutoMovieCompilerFilm, IAutoMovieExportOutcome, IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import { deliveryFailure } from "./deliveryFailure";

export class DeliveryPlan implements IAutoMovieFilmDeliveryPlan {
  public readonly type = "plan";
  public readonly expected: IAutoMovieFilmDeliveryPlan.IContent;
  public readonly segments: readonly IAutoMovieFilmDeliveryPlan.ISegment[];
  public readonly reservations: readonly IAutoMovieFilmDeliveryPlan.IReservation[];
  private captures: readonly IDeliveryCapture[] | null;
  private readonly fingerprint: string;

  public constructor(
    private readonly owner: object,
    captures: readonly IDeliveryCapture[],
    resources: readonly IAutoMovieFilmDeliveryPlan.IResource[],
    private readonly outcomes: readonly IAutoMovieExportOutcome[],
    digest: (content: IAutoMovieFilmDeliveryPlan.IContent) => string,
  ) {
    this.captures = captures;
    this.expected = structuredClone({ resources, channels: captures.flatMap((capture: IDeliveryCapture) => capture.channels) });
    this.fingerprint = digest(this.expected);
    this.segments = structuredClone(captures.map((capture: IDeliveryCapture) => capture.segment));
    this.reservations = this.segments.map((segment: IAutoMovieFilmDeliveryPlan.ISegment, i: number):
      IAutoMovieFilmDeliveryPlan.IReservation => ({
      entryId: segment.entryId, bytes: captures[i]!.bytes,
      capture: (probe: IAutoMovieFilmDeliveryPlan.IProbe): ReturnType<IAutoMovieFilmDeliveryPlan.IReservation["capture"]> => {
        const capture: IDeliveryCapture | undefined = this.captures?.[i];
        const index: number = segment.probes.indexOf(probe);
        const reference: IAutoMovieFilmDeliveryPlan.IProbe | undefined = capture?.segment.probes[index];
        if (!capture || !reference || probe.second !== reference.second || probe.side !== reference.side ||
          probe.channels.length !== reference.channels.length || probe.channels.some((path: readonly string[], j: number): boolean =>
            path.length !== reference.channels[j]!.length || path.some((part: string, k: number): boolean => part !== reference.channels[j]![k])))
          return deliveryFailure("The probe is foreign, modified or released.");
        return { success: true, value: capture.rows[index]!.map((row: Float64Array): Float64Array => row.slice()) };
      },
    }));
  }

  public assess(owner: object, decoded: IAutoMovieFilmDeliveryPlan.IContent,
    digest: (content: IAutoMovieFilmDeliveryPlan.IContent) => string): ReturnType<IAutoMovieCompilerFilm["assessDelivery"]> {
    if (!this.captures || owner !== this.owner) return deliveryFailure("The plan belongs to a different source or is released.");
    this.release();
    if (digest(this.expected) !== this.fingerprint || digest(decoded) !== this.fingerprint)
      return deliveryFailure("The decoded channel knots, interpolation, destination or resource changed.");
    return { success: true, value: { type: "accepted", outcomes: structuredClone(this.outcomes), losses: [] } };
  }

  public release(): void {
    this.captures = null;
  }
}
