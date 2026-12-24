import type { IAutoMovieSoundLayout } from "@automovie/interface";

/**
 * Where a loudspeaker of each FFmpeg channel stands, in the order in which FFmpeg
 * interleaves the channels.
 *
 * The angles are those of ITU-R BS.2051. The pair behind the listener stands at 110
 * degrees where a layout has a centre and no side pair, as ITU-R BS.775 places the
 * surround of five channels: `readDeliverySpeakers` moves it. Signals for headphones and
 * downmixed stereo count as the front pair, since each ear hears one of them.
 *
 * @reference https://github.com/FFmpeg/FFmpeg/blob/140fd653aed8cad774f991ba083e2d01e86420c7/libavutil/channel_layout.h
 */
export const DELIVERY_CHANNEL_PLACES: Readonly<
  Record<string, Omit<IAutoMovieSoundLayout.ISpeaker, "label">>
> = {
  FL: { azimuthDegrees: 30 },
  FR: { azimuthDegrees: -30 },
  FC: { azimuthDegrees: 0 },
  LFE: { azimuthDegrees: 0, lowFrequencyEffects: true },
  BL: { azimuthDegrees: 135 },
  BR: { azimuthDegrees: -135 },
  FLC: { azimuthDegrees: 15 },
  FRC: { azimuthDegrees: -15 },
  BC: { azimuthDegrees: 180 },
  SL: { azimuthDegrees: 90 },
  SR: { azimuthDegrees: -90 },
  TC: { azimuthDegrees: 0, elevationDegrees: 90 },
  TFL: { azimuthDegrees: 45, elevationDegrees: 30 },
  TFC: { azimuthDegrees: 0, elevationDegrees: 30 },
  TFR: { azimuthDegrees: -45, elevationDegrees: 30 },
  TBL: { azimuthDegrees: 135, elevationDegrees: 30 },
  TBC: { azimuthDegrees: 180, elevationDegrees: 30 },
  TBR: { azimuthDegrees: -135, elevationDegrees: 30 },
  DL: { azimuthDegrees: 30 },
  DR: { azimuthDegrees: -30 },
  WL: { azimuthDegrees: 60 },
  WR: { azimuthDegrees: -60 },
  SDL: { azimuthDegrees: 90 },
  SDR: { azimuthDegrees: -90 },
  LFE2: { azimuthDegrees: 0, lowFrequencyEffects: true },
  TSL: { azimuthDegrees: 90, elevationDegrees: 30 },
  TSR: { azimuthDegrees: -90, elevationDegrees: 30 },
  BFC: { azimuthDegrees: 0, elevationDegrees: -30 },
  BFL: { azimuthDegrees: 45, elevationDegrees: -30 },
  BFR: { azimuthDegrees: -45, elevationDegrees: -30 },
  BIL: { azimuthDegrees: 30 },
  BIR: { azimuthDegrees: -30 },
};
