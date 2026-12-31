import type { AutoMovieArchetypeWheelService } from "../../../../templates/vehicles/AutoMovieArchetypeWheelService";

/** The colours of the wheel, hub, fastener, wrench and jack. */
export const WHEEL_SERVICE_COLORS: Readonly<
  Record<AutoMovieArchetypeWheelService.Colored, string>
> = {
  carrier: "#505761",
  flange: "#808994",
  pilot: "#a1abb4",
  tyre: "#242528",
  rim: "#7f8a96",
  stem: "#777f86",
  clamp: "#8d959c",
  hex: "#a5adb4",
  socket: "#8a939c",
  extension: "#a0a8b1",
  bar: "#455261",
  jackHousing: "#ad3827",
  jackSteel: "#777f88",
  crankGrip: "#26292e",
};
