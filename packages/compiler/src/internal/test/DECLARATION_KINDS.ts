import type { DeclarationKinds } from "../records/inputs/DeclarationKinds";
import { sessionKinds } from "../session/sessionKinds";

/** The declaration schemas of a session without additional generators. */
export const DECLARATION_KINDS: DeclarationKinds = sessionKinds([]);
