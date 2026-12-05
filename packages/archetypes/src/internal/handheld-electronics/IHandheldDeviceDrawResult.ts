import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";

/**
 * A given device's admitted complete dimensions and a builder attached to its
 * draw session.
 */
export interface IHandheldDeviceDrawResult<Id extends string> {
  /**
   * The composite builder that records the selected device's dimension
   * provenance.
   */
  builder: AutoMovieArchetypeBuilder<Id, HandheldDeviceDimension>;

  /** Complete admitted case dimensions in metres and mass in kilograms. */
  size: Record<HandheldDeviceDimension, number>;
}
