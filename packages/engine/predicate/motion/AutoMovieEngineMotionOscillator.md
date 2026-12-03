# src/motion/AutoMovieEngineMotionOscillator.ts#AutoMovieEngineMotionOscillator.preparePair

## @evidence contracts/development/common.md#meaningful-documentation

The operation binds two positive inertial masses, their world positions and velocities, and the fully specified rest offset. The frequency is the relative mode's undamped frequency. The response returns both ends' positions and velocities at elapsed seconds and a conservative bound on the relative excursion.

## @evidence contracts/development/implementation.md#principled-implementation

The equal and opposite forces leave the mass-weighted centre moving at its initial velocity. Subtracting the two equations of motion gives the existing damped oscillator with reduced mass. Position and velocity combine the centre and relative modes with the opposite body's mass fraction. The initial normalized relative energy gives the excursion bound because nonnegative damping cannot increase it.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the mass fractions, initial centre and relative states, and the oscillator's coefficients. Each sample reads the relative mode once and reconstructs both ends in constant work and space. The response retains one state and no time-indexed cache.
