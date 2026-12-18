/**
 * The largest error of an assembled model: OpenSim `7e60ab548b` asks Simbody's
 * assembler for an accuracy of 1e-9 (`OpenSim/Simulation/Model/Model.cpp`),
 * whose tolerance is a tenth of it (`simbody/internal/Assembler.h`,
 * `getErrorToleranceInUse`).
 */
export const MODEL_CLOSED: number = 1e-10;
