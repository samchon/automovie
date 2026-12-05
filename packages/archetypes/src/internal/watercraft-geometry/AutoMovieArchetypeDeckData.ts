/**
 * The guardrail standard read.
 */
const ISO_5480: string =
  "ISO 5480:2020, Ships and marine technology - Guardrails for cargo ships, clause 5 (https://cdn.standards.iteh.ai/samples/74627/8b1132a3a0654ce98249a55f7c4ff165/ISO-5480-2020.pdf), which meets the 1966 Load Line Convention's regulation 25(2) and (3): bulwarks or guard rails at least 1 m high, at least three trajectories, the opening below the lowest trajectory at most 230 mm and the others at most 380 mm apart, stanchions about 1.5 m apart (MCA, Instructions to Surveyors - International Load Line, MSIS41 R05.23, p. 78, https://assets.publishing.service.gov.uk/media/644633e96dda69000d11e2e6/MSIS41_International_Load_Line_R05.23.pdf)";

export const AutoMovieArchetypeDeckData = {
  ISO_5480,
} as const;
