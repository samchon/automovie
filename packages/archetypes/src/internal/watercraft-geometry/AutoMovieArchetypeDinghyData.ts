import { AutoMovieEngineVector3 } from "@automovie/engine";

const HULL: string =
  "RS Sailing Feva Mk2 specifications: https://www.rssailing.com/project/rs-feva/";

const RIG: string =
  "RS Sailing Feva Mk2 rigging guide §§3.14–3.18: https://www.rssailing.com/wp-content/uploads/guides/RSFevaRiggingGuideMk2.pdf";

const v: typeof AutoMovieEngineVector3.create = AutoMovieEngineVector3.create;

export const AutoMovieArchetypeDinghyData = {
  HULL,
  RIG,
  v,
} as const;
