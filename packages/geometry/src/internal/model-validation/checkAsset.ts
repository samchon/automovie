import {
  IAutoMovieAssetProvenance,
  IAutoMovieAssetUse,
  type IAutoMovieTextureImageFacts,
} from "@automovie/interface";

import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import type { ICheckAssetProps } from "./ICheckAssetProps";
import { findRefusedEligibility } from "./findRefusedEligibility";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/**
 * Check registration, exact production/consumer authorization, a recorded
 * eligibility decision, allowed header media and positive bounded pixel edges.
 *
 * The ledger owns identity and this helper owns the cited slot's closure
 * policy.
 *
 * It does not redigest bytes or certify complete image decoding.
 *
 * Unregistered/unreadable/disallowed assets report at the citing slot with
 * field-specific dimensions.
 *
 * One map lookup plus record-use scan and facts callback dominate; fixed
 * media/dimension checks follow.
 *
 * The coordinator shares its records map and the host may cache facts by
 * current byte identity.
 *
 * Only caller-owned diagnostics remain; asset/facts references are borrowed
 * without an image load.
 */
export function checkAsset(props: ICheckAssetProps): void {
  const record: IAutoMovieAssetProvenance | undefined = props.records.get(
    props.asset,
  );
  if (record === undefined) {
    props.out.push(
      "type",
      props.path,
      `texture asset "${props.asset}" is not registered in the project asset manifest; register its path, current digest and consumer binding before compiling`,
      props.asset,
    );
    return;
  }
  if (
    !record.uses.some(
      (use: IAutoMovieAssetUse): boolean =>
        use.production === props.input.production &&
        use.consumer.kind === props.consumer.kind &&
        use.consumer.id === props.consumer.id,
    )
  )
    props.out.push(
      "type",
      props.path,
      `asset "${props.asset}" carries no ${props.consumer.kind} use for "${props.consumer.id}" in production "${props.input.production}"; add the exact typed ledger entry`,
      props.consumer.id,
    );
  const refused: string | null = findRefusedEligibility(
    record,
    props.input.production,
  );
  if (refused !== null)
    props.out.push(
      "type",
      props.path,
      `asset "${props.asset}" may not be used: ${refused}`,
      props.asset,
    );
  const facts: IAutoMovieTextureImageFacts | undefined = props.input.facts(
    props.asset,
  );
  if (facts === undefined) {
    props.out.push(
      "type",
      props.path,
      props.refusal === undefined
        ? `asset "${props.asset}" is bound as an image but its bytes are not a readable PNG, JPEG, WebP or Radiance image`
        : `cannot read texture asset "${props.asset}": ${props.refusal}`,
      props.asset,
    );
    return;
  }
  if (!props.media.has(facts.mediaType)) {
    props.out.push(
      "type",
      props.path,
      `asset "${props.asset}" is ${facts.mediaType}, which this slot cannot sample; expected one of ${[...props.media].sort(compareCodeUnits).join(", ")}`,
      facts.mediaType,
    );
    return;
  }
  for (const axis of ["width", "height"] as const) {
    const value: number = facts[axis];
    if (value <= 0)
      props.out.push(
        "range",
        `${props.path}.${axis}`,
        `asset "${props.asset}" reports a ${axis} of ${value}; an image must measure a positive whole number of pixels`,
        value,
      );
  }
}
