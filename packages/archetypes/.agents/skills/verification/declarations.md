# Check the declarations

## Expose the work

- Name the observable requirement behind each model, environment and variant. Exercise it through the public SDK. Check missing behavior and unnecessary restrictions against that requirement.
- Trace imports through the declaration helpers. Allow types, declaration builders and authored data. Check what each expression decides, including arithmetic inside builders.
- Apply the [bypass test](../construction/principle.md#recognize-a-bypass) to each function the family and its helpers hold.
- Request one result. Only that result and the results it depends on may be computed.
- Change one dimension and request the same results. Only results that read the dimension, directly or through another result, may be computed again.
- Change an unrelated input and check that both the result and its findings stay the same.

## Find motion

- Apply the [motion test](../construction/principle.md#no-motion) to each parameter, field, table and returned value.
- Reject clips, animated tracks and sequences of poses. For a ride, verify that the fixed path stays the same when its traversal timing changes.
- Read the model at the same joint values in forward, backward and shuffled order. Equal joint values must give equal models.
