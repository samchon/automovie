import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { HANDHELD_DEVICE_BANDS } from "./HANDHELD_DEVICE_BANDS";
import { HANDHELD_DEVICE_MODELS } from "./HANDHELD_DEVICE_MODELS";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";
import type { HandheldDeviceFigures } from "./HandheldDeviceFigures";
import type { HandheldDeviceKind } from "./HandheldDeviceKind";
import type { HandheldDeviceModel } from "./HandheldDeviceModel";
import type { IHandheldDeviceDrawResult } from "./IHandheldDeviceDrawResult";
import type { IHandheldDeviceParams } from "./IHandheldDeviceParams";

/**
 * Admit the selected device's settings and prepare a geometry builder.
 *
 * @param kind Saved device kind whose bands and catalogue apply.
 * @param name Displayed name for the model.
 * @param params Optional scene ID and the selected kind's applicable
 *   settings.
 * @param seed Numeric seed or undefined for band midpoints and first model.
 * @returns Complete size and the builder carrying dimension provenance.
 * @throws {AutoMovieArchetypeRefusal} If a dimension or model is
 *   inadmissible.
 */
export function drawHandheldDevice<Id extends string>(
  kind: HandheldDeviceKind,
  name: string,
  params: Omit<IHandheldDeviceParams, "kind">,
  seed: number | undefined,
): IHandheldDeviceDrawResult<Id> {
  const drawHandheldDevice: AutoMovieArchetypeDrawSession<HandheldDeviceDimension> =
    new AutoMovieArchetypeDrawSession<HandheldDeviceDimension>(
      "device",
      HANDHELD_DEVICE_UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<HandheldDeviceDimension, number>> = drawHandheldDevice.dimensions(
    HANDHELD_DEVICE_BANDS[kind],
    HANDHELD_DEVICE_BANDS,
  );
  const figures: HandheldDeviceFigures = drawHandheldDevice.model<HandheldDeviceModel>(
    "model",
    params.model,
    HANDHELD_DEVICE_MODELS[kind],
  ).figures;
  const size: Partial<Record<HandheldDeviceDimension, number>> = {
    ...drawn,
    ...figures,
  };
  return {
    builder: new AutoMovieArchetypeBuilder<Id, HandheldDeviceDimension>({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name,
      draw: drawHandheldDevice,
    }),
    size: {
      width: size.width!,
      height: size.height!,
      thickness: size.thickness!,
      mass: size.mass!,
    },
  };
}
