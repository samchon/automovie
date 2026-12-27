import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliveryVideoLog } from "../delivery/IDeliveryVideoLog";
import type { IFfmpegPipe } from "../ffmpeg/IFfmpegPipe";

type Outcome = IAutoMovieResult<IDeliveryVideoLog, IAutoMovieDeliveryDecodeError, null>;

/** Keep the first decoder failure as evidence while encoding continues. */
export function prepareReferenceVideo(
  pipe: IFfmpegPipe,
  log: IDeliveryVideoLog,
): {
  readonly failed: boolean;
  write(bytes: Uint8Array): Promise<void>;
  finish(): Promise<Outcome>;
} {
  let failure: Outcome | undefined;
  return {
    get failed(): boolean {
      return failure !== undefined;
    },
    async write(bytes: Uint8Array): Promise<void> {
      if (failure) return;
      try {
        await pipe.write(bytes);
      } catch (error) {
        failure = refusedReferenceVideo(error);
        await pipe.abort();
      }
    },
    async finish(): Promise<Outcome> {
      if (failure) return failure;
      try {
        await pipe.finish();
        return { success: true, value: log };
      } catch (error) {
        return (failure = refusedReferenceVideo(error));
      }
    },
  };
}

/** Report the reference stream that could not be decoded during encoding. */
function refusedReferenceVideo(
  cause: unknown,
): Outcome {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "inspection",
        kind: "delivery-decode",
        severity: "error",
        path: "reference.video",
        value: cause,
        expected: "Complete video reference-decode evidence",
        reason: cause instanceof Error ? cause.message : String(cause),
        fix: "Run the delivery render again with a working reference decoder",
      },
    ],
  };
}
