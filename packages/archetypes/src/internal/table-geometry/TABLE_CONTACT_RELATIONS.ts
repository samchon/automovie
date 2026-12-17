import { createTableContactRelations } from "./createTableContactRelations";

/** Designed joins and clearances by table structure, in metres. */
export const TABLE_CONTACT_RELATIONS: ReturnType<typeof createTableContactRelations> =
  createTableContactRelations();
