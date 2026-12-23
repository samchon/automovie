import { PACKAGE_DOCS_ROOT } from "./PACKAGE_DOCS_ROOT";

/**
 * Names the docs subtree that holds every authored narrative body.
 *
 * Every authored claim hosts this tree, and every inherited reference selects
 * it, because each layer's authored text lives only in the body.
 */
export const BODY_ROOT: string = `${PACKAGE_DOCS_ROOT}/body`;
