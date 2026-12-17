import { createCarContactRelations } from "./createCarContactRelations";

/** Designed joins and clearances by car kind, in metres. */
export const CAR_CONTACT_RELATIONS: ReturnType<typeof createCarContactRelations> =
  createCarContactRelations();
