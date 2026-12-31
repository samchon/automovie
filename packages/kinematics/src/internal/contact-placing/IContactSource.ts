import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IMovementSource } from "../mass-movement/IMovementSource";

/** What one request places its contacts from. */
export interface IContactSource
  extends AutoMovieKinematicsContactPlacing.IProps, Pick<IMovementSource, "weigh"> {}
