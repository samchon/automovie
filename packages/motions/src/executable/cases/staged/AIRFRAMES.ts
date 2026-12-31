import { AutoMovieArchetypeAircraft, AutoMovieArchetypeHelicopter } from "@automovie/archetypes";

/** Forms of the light aircraft of the cases, read from the model's own reference table. */
export const AIRCRAFT_FORM: Readonly<Record<AutoMovieArchetypeAircraft.FormDimension, number>> =
  AutoMovieArchetypeAircraft.REFERENCE;

/** Forms of the light helicopter of the cases, read from the model's own reference table. */
export const HELICOPTER_FORM: Readonly<Record<AutoMovieArchetypeHelicopter.FormDimension, number>> =
  AutoMovieArchetypeHelicopter.REFERENCE;
