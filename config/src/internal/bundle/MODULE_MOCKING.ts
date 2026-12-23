/** A test file that replaces modules, which only Vitest's own loader can do. */
export const MODULE_MOCKING: RegExp = /\bvi\s*\.\s*(?:mock|doMock|importActual|importMock|resetModules)\b/u;
